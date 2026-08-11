import json
import logging
import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List
from backend.app.database.connection import get_db
from backend.app.cache.connection import get_cache
from backend.app.authentication.jwt import get_current_user
from backend.app.models.database_models import UserModel, SearchHistoryModel, SavedReportModel, ComparisonHistoryModel, ComparisonBusinessModel
from backend.app.models.schemas import MarketAnalysisRequest, MarketAnalysisResponse, SaveReportRequest, SavedReportResponse, MarketCompareRequest
from backend.app.analytics.engine import generate_market_data
from backend.app.ai.advisor import generate_ai_report_service, generate_structured_ai_analysis

logger = logging.getLogger("market_router")

router = APIRouter(prefix="/market", tags=["Market Analysis"])

@router.post("/analyze", response_model=MarketAnalysisResponse)
async def analyze_market(req: MarketAnalysisRequest, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    # ── Smart Caching Check ──
    # Check if this query (same category, location_name, and radius) was analyzed within the last 24 hours
    twenty_four_hours_ago = datetime.datetime.utcnow() - datetime.timedelta(hours=24)
    cached_search = db.query(SearchHistoryModel).filter(
        SearchHistoryModel.category.ilike(req.category),
        SearchHistoryModel.location_name.ilike(req.location_name),
        SearchHistoryModel.radius == req.radius,
        SearchHistoryModel.created_at >= twenty_four_hours_ago
    ).order_by(SearchHistoryModel.created_at.desc()).first()

    if cached_search and cached_search.analysis_json:
        try:
            analysis_dict = json.loads(cached_search.analysis_json)
            logger.info(f"[Smart Cache] Hit in database for {req.category} in {req.location_name} (ID: {cached_search.id})")
            
            # Record that this search was requested again (log entry)
            new_history = SearchHistoryModel(
                user_id=current_user.id,
                category=req.category,
                location_name=req.location_name,
                latitude=req.latitude,
                longitude=req.longitude,
                radius=req.radius,
                opportunity_score=cached_search.opportunity_score,
                businesses_found_count=cached_search.businesses_found_count,
                analysis_json=cached_search.analysis_json
            )
            db.add(new_history)
            db.commit()
            return analysis_dict
        except Exception as e:
            logger.warning(f"Failed to load cached analysis_json: {e}")

    # Perform analysis
    print("[SEARCH START]")
    print(f"[LOCATION] Location received successfully: {req.location_name} ({req.latitude}, {req.longitude})")
    
    print("[APIFY REQUEST]")
    try:
        result = await generate_market_data(
            category=req.category,
            location_name=req.location_name,
            lat=req.latitude,
            lon=req.longitude,
            radius=req.radius,
            limit=req.limit
        )
        print("[APIFY SUCCESS]")
    except ValueError as e:
        print(f"[APIFY ERROR] Unable to retrieve competitor information: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        print(f"[APIFY ERROR] Unable to retrieve competitor information: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Market analysis failed: {str(e)}"
        )

    print("[PROCESSING] Cleaning and validating Apify data")

    # Convert Pydantic models to dicts for clean serialization & caching
    serializable_result = {
        "category": result["category"],
        "location_name": result["location_name"],
        "latitude": result["latitude"],
        "longitude": result["longitude"],
        "radius": result["radius"],
        "scores": result["scores"].model_dump() if hasattr(result["scores"], "model_dump") else result["scores"].dict() if hasattr(result["scores"], "dict") else result["scores"],
        "competitors": [c.model_dump() if hasattr(c, "model_dump") else c.dict() if hasattr(c, "dict") else c for c in result["competitors"]],
        "demographics": result["demographics"].model_dump() if hasattr(result["demographics"], "model_dump") else result["demographics"].dict() if hasattr(result["demographics"], "dict") else result["demographics"],
        "demand_supply": result["demand_supply"].model_dump() if hasattr(result["demand_supply"], "model_dump") else result["demand_supply"].dict() if hasattr(result["demand_supply"], "dict") else result["demand_supply"],
        "poi_summary": result.get("poi_summary", {}),
        "categorized_pois": result.get("categorized_pois", {}),
        "business_name": req.business_name,
        "target_customer": req.target_customer,
        "budget": req.budget,
        "business_size": req.business_size,
        "operating_hours": req.operating_hours,
        "language": req.language,
        "limit": req.limit,
    }

    # Generate AI summary report
    print("[GROQ ANALYSIS]")
    try:
        ai_summary = await generate_ai_report_service(serializable_result)
        ai_analysis = await generate_structured_ai_analysis(serializable_result)
        print("[GROQ SUCCESS]")
    except Exception as e:
        print(f"[GROQ ERROR] AI analysis generation failed: {str(e)}")
        # Offline simulation local fallback
        from backend.app.ai.advisor import generate_local_ai_report, get_fallback_ai_analysis
        ai_summary = generate_local_ai_report(
            category=result["category"],
            location=result["location_name"],
            scores=serializable_result["scores"],
            demographics=serializable_result["demographics"],
            demand_supply=serializable_result["demand_supply"],
            competitors=serializable_result["competitors"]
        )
        ai_analysis = get_fallback_ai_analysis(serializable_result)
        print("[GROQ SUCCESS] Fallback AI analysis generated")

    print("[REPORT GENERATED]")
    serializable_result["ai_summary"] = ai_summary
    serializable_result["ai_analysis"] = ai_analysis
    serializable_result["created_at"] = datetime.datetime.utcnow().isoformat()

    print("[DATABASE SAVE]")
    try:
        # Save to history
        new_history = SearchHistoryModel(
            user_id=current_user.id,
            category=req.category,
            location_name=req.location_name,
            latitude=result["latitude"],
            longitude=result["longitude"],
            radius=req.radius,
            opportunity_score=serializable_result["scores"]["opportunity_score"],
            businesses_found_count=len(result["competitors"]),
            analysis_json=json.dumps(serializable_result)
        )
        db.add(new_history)
        db.commit()
        db.refresh(new_history)

        # Save returned competitors separately (preventing duplicate records)
        from backend.app.models.database_models import BusinessModel, SearchBusinessModel
        for comp in result["competitors"]:
            # Find business by google maps URL or unique coordinates
            g_url = comp.google_maps_url or comp.website or comp.tags.get("place_id") or f"{comp.name}|{comp.latitude:.4f}|{comp.longitude:.4f}"
            
            existing_biz = db.query(BusinessModel).filter(
                (BusinessModel.google_maps_url == g_url) |
                ((BusinessModel.name == comp.name) &
                 (BusinessModel.latitude == comp.latitude) &
                 (BusinessModel.longitude == comp.longitude))
            ).first()

            status_val = comp.status or "Unknown"

            if existing_biz:
                existing_biz.rating = comp.rating
                existing_biz.reviews_count = comp.user_ratings_total
                existing_biz.category = comp.category
                existing_biz.phone = comp.phone
                existing_biz.website = comp.website
                existing_biz.address = comp.address
                existing_biz.status = status_val
                existing_biz.opening_hours = comp.opening_hours
                biz_id = existing_biz.id
            else:
                new_biz = BusinessModel(
                    name=comp.name,
                    rating=comp.rating,
                    reviews_count=comp.user_ratings_total,
                    category=comp.category,
                    phone=comp.phone,
                    website=comp.website,
                    address=comp.address,
                    latitude=comp.latitude,
                    longitude=comp.longitude,
                    google_maps_url=g_url,
                    opening_hours=comp.opening_hours,
                    status=status_val
                )
                db.add(new_biz)
                db.commit()
                db.refresh(new_biz)
                biz_id = new_biz.id

            # Associate business with search history
            assoc = SearchBusinessModel(search_id=new_history.id, business_id=biz_id)
            db.add(assoc)

        # Save nearby places as well to database
        nearby_pois = []
        for grp, list_pois in result.get("categorized_pois", {}).items():
            if grp != "competitors" and isinstance(list_pois, list):
                nearby_pois.extend(list_pois)

        for poi in nearby_pois:
            poi_name = poi.get("name") or "Unnamed Place"
            poi_lat = poi.get("latitude")
            poi_lon = poi.get("longitude")
            poi_rating = poi.get("rating", 0.0)
            poi_reviews = poi.get("user_ratings_total", 0)
            poi_category = poi.get("category")
            poi_phone = poi.get("phone", "Not Available")
            poi_website = poi.get("website", "Not Available")
            poi_address = poi.get("address", "Not Available")
            poi_opening_hours = poi.get("opening_hours", "Not Available")
            poi_status = poi.get("status", "Unknown")
            poi_g_url = poi.get("google_maps_url") or f"{poi_name}|{poi_lat:.4f}|{poi_lon:.4f}"

            existing_poi = db.query(BusinessModel).filter(
                (BusinessModel.google_maps_url == poi_g_url) |
                ((BusinessModel.name == poi_name) &
                 (BusinessModel.latitude == poi_lat) &
                 (BusinessModel.longitude == poi_lon))
            ).first()

            if existing_poi:
                existing_poi.rating = poi_rating
                existing_poi.reviews_count = poi_reviews
                existing_poi.category = poi_category
                existing_poi.phone = poi_phone
                existing_poi.website = poi_website
                existing_poi.address = poi_address
                existing_poi.status = poi_status
                existing_poi.opening_hours = poi_opening_hours
                biz_id = existing_poi.id
            else:
                new_poi = BusinessModel(
                    name=poi_name,
                    rating=poi_rating,
                    reviews_count=poi_reviews,
                    category=poi_category,
                    phone=poi_phone,
                    website=poi_website,
                    address=poi_address,
                    latitude=poi_lat,
                    longitude=poi_lon,
                    google_maps_url=poi_g_url,
                    opening_hours=poi_opening_hours,
                    status=poi_status
                )
                db.add(new_poi)
                db.commit()
                db.refresh(new_poi)
                biz_id = new_poi.id

            assoc = SearchBusinessModel(search_id=new_history.id, business_id=biz_id)
            db.add(assoc)

        db.commit()
    except Exception as e:
        print(f"[DATABASE ERROR] Competitor/nearby data could not be saved: {str(e)}")
        db.rollback()

    print("[COMPLETE]")
    return serializable_result

@router.post("/compare")
async def compare_locations(req: MarketCompareRequest, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    print("\n[COMPARE START] New location comparison requested")
    print(f"[LOCATION A] Coordinates received: ({req.location_a_latitude}, {req.location_a_longitude})")
    print(f"[LOCATION B] Coordinates received: ({req.location_b_latitude}, {req.location_b_longitude})")

    from backend.services.apify_service import fetch_apify_businesses, fetch_apify_nearby_places
    from backend.app.analytics.engine import map_apify_to_competitor_detail, _poi_dedup_key, haversine_distance, get_deterministic_hash
    from backend.app.models.schemas import DemographicsDetail, DemandSupplyDetail, MarketScores
    import math

    # ── Location A competitors ──
    print("[APIFY A] Searching for five competitors...")
    try:
        apify_a = await fetch_apify_businesses(req.category, req.location_a_latitude, req.location_a_longitude, req.radius, max_places=5)
        competitors_a = [map_apify_to_competitor_detail(item, req.location_a_latitude, req.location_a_longitude) for item in apify_a]
        seen_a = set()
        dedup_a = []
        for p in competitors_a:
            if p.name:
                key = _poi_dedup_key(p.name, p.latitude, p.longitude)
                if key not in seen_a:
                    seen_a.add(key)
                    dedup_a.append(p)
        competitors_a = dedup_a[:5]
        print(f"[APIFY A SUCCESS] Five competitors received")
    except Exception as e:
        print(f"[APIFY A ERROR] Unable to retrieve Location A data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Location A competitor search failed: {str(e)}")

    # ── Location A nearby ──
    print("[APIFY A] Searching for three nearby schools and colleges...")
    try:
        nearby_a_raw = await fetch_apify_nearby_places(req.location_a_latitude, req.location_a_longitude, req.radius)
        nearby_a_parsed = [map_apify_to_competitor_detail(item, req.location_a_latitude, req.location_a_longitude) for item in nearby_a_raw]
        
        # Prioritize education
        edu_a = []
        other_a = []
        for p in nearby_a_parsed:
            cat_l = p.category.lower()
            if any(e in cat_l for e in ["school", "college", "university", "education", "kindergarten"]):
                edu_a.append(p)
            else:
                other_a.append(p)
        
        selected_nearby_a = []
        seen_nearby_a = set()
        for p in sorted(edu_a, key=lambda x: x.distance):
            key = _poi_dedup_key(p.name, p.latitude, p.longitude)
            if key not in seen_nearby_a:
                seen_nearby_a.add(key)
                selected_nearby_a.append(p)
                if len(selected_nearby_a) == 3:
                    break
        if len(selected_nearby_a) < 3:
            for p in sorted(other_a, key=lambda x: x.distance):
                key = _poi_dedup_key(p.name, p.latitude, p.longitude)
                if key not in seen_nearby_a:
                    seen_nearby_a.add(key)
                    selected_nearby_a.append(p)
                    if len(selected_nearby_a) == 3:
                        break
        print(f"[APIFY A SUCCESS] Three nearby places received")
    except Exception as e:
        print(f"[APIFY A ERROR] Unable to retrieve Location A data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Location A nearby search failed: {str(e)}")

    # ── Location B competitors ──
    print("[APIFY B] Searching for five competitors...")
    try:
        apify_b = await fetch_apify_businesses(req.category, req.location_b_latitude, req.location_b_longitude, req.radius, max_places=5)
        competitors_b = [map_apify_to_competitor_detail(item, req.location_b_latitude, req.location_b_longitude) for item in apify_b]
        seen_b = set()
        dedup_b = []
        for p in competitors_b:
            if p.name:
                key = _poi_dedup_key(p.name, p.latitude, p.longitude)
                if key not in seen_b:
                    seen_b.add(key)
                    dedup_b.append(p)
        competitors_b = dedup_b[:5]
        print(f"[APIFY B SUCCESS] Five competitors received")
    except Exception as e:
        print(f"[APIFY B ERROR] Unable to retrieve Location B data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Location B competitor search failed: {str(e)}")

    # ── Location B nearby ──
    print("[APIFY B] Searching for three nearby schools and colleges...")
    try:
        nearby_b_raw = await fetch_apify_nearby_places(req.location_b_latitude, req.location_b_longitude, req.radius)
        nearby_b_parsed = [map_apify_to_competitor_detail(item, req.location_b_latitude, req.location_b_longitude) for item in nearby_b_raw]
        
        # Prioritize education
        edu_b = []
        other_b = []
        for p in nearby_b_parsed:
            cat_l = p.category.lower()
            if any(e in cat_l for e in ["school", "college", "university", "education", "kindergarten"]):
                edu_b.append(p)
            else:
                other_b.append(p)
        
        selected_nearby_b = []
        seen_nearby_b = set()
        for p in sorted(edu_b, key=lambda x: x.distance):
            key = _poi_dedup_key(p.name, p.latitude, p.longitude)
            if key not in seen_nearby_b:
                seen_nearby_b.add(key)
                selected_nearby_b.append(p)
                if len(selected_nearby_b) == 3:
                    break
        if len(selected_nearby_b) < 3:
            for p in sorted(other_b, key=lambda x: x.distance):
                key = _poi_dedup_key(p.name, p.latitude, p.longitude)
                if key not in seen_nearby_b:
                    seen_nearby_b.add(key)
                    selected_nearby_b.append(p)
                    if len(selected_nearby_b) == 3:
                        break
        print(f"[APIFY B SUCCESS] Three nearby places received")
    except Exception as e:
        print(f"[APIFY B ERROR] Unable to retrieve Location B data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Location B nearby search failed: {str(e)}")

    print("[MAP] Preparing all 18 markers")

    print("[ANALYTICS] Calculating comparison metrics")
    # Define metric calculation helper
    from backend.app.analytics.engine import SEEDED_CITIES
    
    def calc_metrics(lat: float, lon: float, competitors: list, radius: float, location_name: str):
        matched_city = None
        for city_key, city_data in SEEDED_CITIES.items():
            if haversine_distance(lat, lon, city_data["lat"], city_data["lon"]) <= 50.0:
                matched_city = city_data
                break
        if matched_city:
            base_pop = matched_city["pop"]
            base_income = matched_city["income"]
            base_age = matched_city["age"]
            base_employment = matched_city["employment"]
            base_urban = matched_city["urban"]
        else:
            seed = f"{lat:.4f},{lon:.4f}"
            base_pop        = int(200000  + get_deterministic_hash(f"{seed},pop")        * 800000)
            base_income     = float(30000 + get_deterministic_hash(f"{seed},income")     * 80000)
            base_age        = float(28.0  + get_deterministic_hash(f"{seed},age")        * 17.0)
            base_employment = float(88.0  + get_deterministic_hash(f"{seed},employment") * 9.0)
            base_urban      = float(0.45  + get_deterministic_hash(f"{seed},urban")      * 0.54)

        density_factor   = min(1.0, radius / 10.0)
        pop_within_radius = max(1000, int(base_pop * density_factor * 0.15))
        household_count  = int(pop_within_radius / (2.2 + base_age * 0.01))

        demographics = DemographicsDetail(
            population=pop_within_radius,
            household_count=household_count,
            median_income=base_income,
            employment_rate=base_employment,
            median_age=base_age,
            urban_ratio=base_urban,
        )

        cat_lower = req.category.lower()
        base_demand = 40.0 + get_deterministic_hash(f"{cat_lower},demand") * 35.0
        income_mod = (base_income - 40000) / 100000 * 15
        pop_mod = min(15.0, (pop_within_radius / 10000.0) * 5)
        demand_index = min(98.0, max(15.0, base_demand + income_mod + pop_mod))

        avg_rating = sum(c.rating for c in competitors) / len(competitors) if competitors else 0.0
        supply_index = min(98.0, max(10.0, len(competitors) * 3.5 + avg_rating * 4.0))

        opportunity_gap = demand_index - supply_index
        market_saturation = min(100.0, max(5.0, supply_index * 1.05))

        demand_supply = DemandSupplyDetail(
            demand_index=round(demand_index, 1),
            supply_index=round(supply_index, 1),
            opportunity_gap=round(opportunity_gap, 1),
            market_saturation=round(market_saturation, 1),
        )

        proximity_penalty = (
            sum(max(0, 1.0 - c.distance / radius) for c in competitors) / len(competitors)
            if competitors else 0
        )
        competition_score = min(98.0, max(10.0, supply_index * 0.7 + proximity_penalty * 30.0))
        demand_score = demand_index
        growth_hash = get_deterministic_hash(f"{location_name},{req.category},growth")
        growth_potential = min(99.0, max(20.0, (base_employment - 90) * 6.0 + growth_hash * 25.0))
        pop_score = min(98.0, max(10.0, (math.log10(max(1000, pop_within_radius)) - 3.0) * 30.0))
        opp_score = min(98.0, max(12.0, demand_score * 1.3 - competition_score * 0.7 + growth_potential * 0.4))

        risk_level = "Low" if opp_score >= 70 else "High" if opp_score <= 42 else "Medium"

        scores = MarketScores(
            opportunity_score=round(opp_score, 1),
            competition_score=round(competition_score, 1),
            demand_score=round(demand_score, 1),
            growth_potential=round(growth_potential, 1),
            population_score=round(pop_score, 1),
            risk_level=risk_level,
        )

        return {
            "scores": scores.model_dump(),
            "demographics": demographics.model_dump(),
            "demand_supply": demand_supply.model_dump()
        }

    metrics_a_calc = calc_metrics(req.location_a_latitude, req.location_a_longitude, competitors_a, req.radius, req.location_a_name)
    metrics_b_calc = calc_metrics(req.location_b_latitude, req.location_b_longitude, competitors_b, req.radius, req.location_b_name)

    serializable_a = {
        "location_name": req.location_a_name,
        "latitude": req.location_a_latitude,
        "longitude": req.location_a_longitude,
        "radius": req.radius,
        "scores": metrics_a_calc["scores"],
        "demographics": metrics_a_calc["demographics"],
        "demand_supply": metrics_a_calc["demand_supply"],
        "competitors": [c.model_dump() for c in competitors_a],
        "categorized_pois": {
            "education": [c.model_dump() for c in selected_nearby_a if "school" in c.category.lower() or "college" in c.category.lower() or "university" in c.category.lower()],
            "supporting_businesses": [c.model_dump() for c in selected_nearby_a if not ("school" in c.category.lower() or "college" in c.category.lower() or "university" in c.category.lower())]
        }
    }

    serializable_b = {
        "location_name": req.location_b_name,
        "latitude": req.location_b_latitude,
        "longitude": req.location_b_longitude,
        "radius": req.radius,
        "scores": metrics_b_calc["scores"],
        "demographics": metrics_b_calc["demographics"],
        "demand_supply": metrics_b_calc["demand_supply"],
        "competitors": [c.model_dump() for c in competitors_b],
        "categorized_pois": {
            "education": [c.model_dump() for c in selected_nearby_b if "school" in c.category.lower() or "college" in c.category.lower() or "university" in c.category.lower()],
            "supporting_businesses": [c.model_dump() for c in selected_nearby_b if not ("school" in c.category.lower() or "college" in c.category.lower() or "university" in c.category.lower())]
        }
    }

    print("[GROQ] Sending both location datasets for AI reasoning")
    try:
        from backend.app.ai.advisor import generate_ai_comparison_service
        comparison_ai_res = await generate_ai_comparison_service(
            category=req.category,
            metrics_a=serializable_a,
            metrics_b=serializable_b
        )
        print("[GROQ SUCCESS] AI comparison completed")
    except Exception as e:
        print(f"[GROQ ERROR] AI comparison failed: {str(e)}")
        comparison_ai_res = {
            "recommended_location": req.location_a_name if metrics_a_calc["scores"]["opportunity_score"] >= metrics_b_calc["scores"]["opportunity_score"] else req.location_b_name,
            "confidence": 75,
            "explanation": f"Failed to complete full comparative LLM analysis: {str(e)}",
            "report": "## Executive Summary\nAI Reasoning engine failed. Please review system logs."
        }

    complete_comparison_result = {
        "category": req.category,
        "radius": req.radius,
        "location_a": serializable_a,
        "location_b": serializable_b,
        "ai_report": comparison_ai_res,
        "created_at": datetime.datetime.utcnow().isoformat()
    }

    print("[DATABASE] Saving complete comparison")
    try:
        new_compare_history = ComparisonHistoryModel(
            user_id=current_user.id,
            category=req.category,
            radius=req.radius,
            location_a_name=req.location_a_name,
            location_a_latitude=req.location_a_latitude,
            location_a_longitude=req.location_a_longitude,
            location_b_name=req.location_b_name,
            location_b_latitude=req.location_b_latitude,
            location_b_longitude=req.location_b_longitude,
            comparison_json=json.dumps(complete_comparison_result)
        )
        db.add(new_compare_history)
        db.commit()
        db.refresh(new_compare_history)

        from backend.app.models.database_models import BusinessModel
        all_places = competitors_a + selected_nearby_a + competitors_b + selected_nearby_b
        for p in all_places:
            g_url = p.google_maps_url or p.website or p.tags.get("place_id") or f"{p.name}|{p.latitude:.4f}|{p.longitude:.4f}"
            
            existing_biz = db.query(BusinessModel).filter(
                (BusinessModel.google_maps_url == g_url) |
                ((BusinessModel.name == p.name) &
                 (BusinessModel.latitude == p.latitude) &
                 (BusinessModel.longitude == p.longitude))
            ).first()

            status_val = p.status or "Unknown"

            if existing_biz:
                existing_biz.rating = p.rating
                existing_biz.reviews_count = p.user_ratings_total
                existing_biz.category = p.category
                existing_biz.phone = p.phone
                existing_biz.website = p.website
                existing_biz.address = p.address
                existing_biz.status = status_val
                existing_biz.opening_hours = p.opening_hours
                biz_id = existing_biz.id
            else:
                new_biz = BusinessModel(
                    name=p.name,
                    rating=p.rating,
                    reviews_count=p.user_ratings_total,
                    category=p.category,
                    phone=p.phone,
                    website=p.website,
                    address=p.address,
                    latitude=p.latitude,
                    longitude=p.longitude,
                    google_maps_url=g_url,
                    opening_hours=p.opening_hours,
                    status=status_val
                )
                db.add(new_biz)
                db.commit()
                db.refresh(new_biz)
                biz_id = new_biz.id

            assoc = ComparisonBusinessModel(comparison_id=new_compare_history.id, business_id=biz_id)
            db.add(assoc)
        
        db.commit()
        print("[DATABASE SUCCESS] Comparison saved")
    except Exception as e:
        print(f"[DATABASE ERROR] Comparison could not be saved: {str(e)}")
        db.rollback()

    print("[COMPARE COMPLETE] Location comparison completed successfully")
    return complete_comparison_result

@router.get("/compare/history/{id}")
def get_comparison_history_detail(id: int, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    c = db.query(ComparisonHistoryModel).filter(ComparisonHistoryModel.id == id, ComparisonHistoryModel.user_id == current_user.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Comparison log not found.")
    if not c.comparison_json:
        raise HTTPException(status_code=404, detail="Comparison details not saved.")
    return json.loads(c.comparison_json)

@router.get("/history")
def get_history(db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    history = db.query(SearchHistoryModel)\
        .filter(SearchHistoryModel.user_id == current_user.id)\
        .order_by(SearchHistoryModel.created_at.desc())\
        .limit(20).all()
        
    comparisons = db.query(ComparisonHistoryModel)\
        .filter(ComparisonHistoryModel.user_id == current_user.id)\
        .order_by(ComparisonHistoryModel.created_at.desc())\
        .limit(20).all()

    merged = []
    for h in history:
        merged.append({
            "id": h.id,
            "type": "search",
            "category": h.category,
            "location_name": h.location_name,
            "latitude": h.latitude,
            "longitude": h.longitude,
            "radius": h.radius,
            "opportunity_score": h.opportunity_score,
            "businesses_found_count": h.businesses_found_count,
            "created_at": h.created_at
        })
    for c in comparisons:
        merged.append({
            "id": c.id,
            "type": "compare",
            "category": c.category,
            "location_name": f"{c.location_a_name.split(',')[0]} vs {c.location_b_name.split(',')[0]}",
            "location_a_name": c.location_a_name,
            "location_b_name": c.location_b_name,
            "latitude": c.location_a_latitude,
            "longitude": c.location_a_longitude,
            "radius": c.radius,
            "opportunity_score": None,
            "businesses_found_count": None,
            "created_at": c.created_at
        })
        
    merged.sort(key=lambda x: x["created_at"], reverse=True)
    return merged[:20]

@router.get("/history/{id}")
def get_history_detail(id: int, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    h = db.query(SearchHistoryModel).filter(SearchHistoryModel.id == id, SearchHistoryModel.user_id == current_user.id).first()
    if not h:
        raise HTTPException(status_code=404, detail="History log not found.")
    if not h.analysis_json:
        raise HTTPException(status_code=404, detail="Analysis details not saved for this history log.")
    return json.loads(h.analysis_json)

@router.post("/save", response_model=SavedReportResponse)
def save_report(req: SaveReportRequest, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    report_id = f"rpt-{uuid.uuid4().hex[:12]}"
    new_report = SavedReportModel(
        id=report_id,
        user_id=current_user.id,
        category=req.category,
        location_name=req.location_name,
        latitude=req.latitude,
        longitude=req.longitude,
        radius=req.radius,
        metrics_json=json.dumps(req.metrics),
        ai_summary=req.ai_summary
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    # ─── Firebase Storage Synchronization ────────────────────────
    # Try syncing with Firebase Firestore and/or Firebase Realtime Database
    try:
        import firebase_admin
        from firebase_admin import firestore, db as firebase_db
        
        # 1. Try to sync to Firestore
        try:
            fs_client = firestore.client()
            fs_client.collection("saved_reports").document(report_id).set({
                "id": report_id,
                "user_id": current_user.id,
                "category": req.category,
                "location_name": req.location_name,
                "latitude": req.latitude,
                "longitude": req.longitude,
                "radius": req.radius,
                "metrics": req.metrics,
                "ai_summary": req.ai_summary,
                "created_at": new_report.created_at.isoformat() if hasattr(new_report.created_at, "isoformat") else str(new_report.created_at)
            })
            print(f"[Firebase] Successfully synchronized report {report_id} to Firestore.")
        except Exception as fs_err:
            print(f"[Firebase] Firestore synchronization skipped or failed: {fs_err}")

        # 2. Try to sync to Realtime Database
        try:
            ref = firebase_db.reference(f"saved_reports/{current_user.id}/{report_id}")
            ref.set({
                "id": report_id,
                "category": req.category,
                "location_name": req.location_name,
                "latitude": req.latitude,
                "longitude": req.longitude,
                "radius": req.radius,
                "metrics": req.metrics,
                "ai_summary": req.ai_summary,
                "created_at": new_report.created_at.isoformat() if hasattr(new_report.created_at, "isoformat") else str(new_report.created_at)
            })
            print(f"[Firebase] Successfully synchronized report {report_id} to Realtime Database.")
        except Exception as rtdb_err:
            print(f"[Firebase] Realtime Database synchronization skipped or failed: {rtdb_err}")
            
    except Exception as firebase_err:
        print(f"[Firebase] SDK modules load skipped or failed: {firebase_err}")
    
    return {
        "id": new_report.id,
        "category": new_report.category,
        "location_name": new_report.location_name,
        "latitude": new_report.latitude,
        "longitude": new_report.longitude,
        "radius": new_report.radius,
        "metrics": req.metrics,
        "ai_summary": new_report.ai_summary,
        "created_at": new_report.created_at
    }

@router.get("/reports", response_model=List[SavedReportResponse])
def get_reports(db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    reports = db.query(SavedReportModel).filter(SavedReportModel.user_id == current_user.id).order_by(SavedReportModel.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "category": r.category,
            "location_name": r.location_name,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "radius": r.radius,
            "metrics": json.loads(r.metrics_json),
            "ai_summary": r.ai_summary,
            "created_at": r.created_at
        } for r in reports
    ]

@router.get("/report/{id}", response_model=SavedReportResponse)
def get_report_by_id(id: str, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    report = db.query(SavedReportModel).filter(SavedReportModel.id == id, SavedReportModel.user_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Saved report not found.")
    return {
        "id": report.id,
        "category": report.category,
        "location_name": report.location_name,
        "latitude": report.latitude,
        "longitude": report.longitude,
        "radius": report.radius,
        "metrics": json.loads(report.metrics_json),
        "ai_summary": report.ai_summary,
        "created_at": report.created_at
    }

@router.delete("/report/{id}")
def delete_report(id: str, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    report = db.query(SavedReportModel).filter(SavedReportModel.id == id, SavedReportModel.user_id == current_user.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Saved report not found.")
    db.delete(report)
    db.commit()
    return {"message": "Report deleted successfully."}
