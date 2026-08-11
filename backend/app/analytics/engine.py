import math
import os
import urllib.parse
import asyncio
import hashlib
import json
import time
import logging
import httpx
from typing import Dict, Any, List, Optional, Tuple
from backend.app.models.schemas import MarketScores, CompetitorDetail, DemographicsDetail, DemandSupplyDetail

logger = logging.getLogger("analytics_engine")

# ─── Constants ────────────────────────────────────────────────────────────────
# Radius limits (metres)
DEFAULT_RADIUS_M = 1000   # 1 km default
MAX_RADIUS_M = 4000        # 4 km maximum

# Seeded demographic data for major cities
SEEDED_CITIES = {
    "san francisco": {"lat": 37.7749, "lon": -122.4194, "income": 126000, "pop": 873000, "age": 38.5, "employment": 96.2, "urban": 0.98},
    "new york":      {"lat": 40.7128, "lon": -74.0060,  "income": 70000,  "pop": 8336000, "age": 36.7, "employment": 94.8, "urban": 0.99},
    "austin":        {"lat": 30.2672, "lon": -97.7431,  "income": 86000,  "pop": 961000,  "age": 33.2, "employment": 96.9, "urban": 0.91},
    "chicago":       {"lat": 41.8781, "lon": -87.6298,  "income": 62000,  "pop": 2695000, "age": 35.1, "employment": 93.5, "urban": 0.97},
    "seattle":       {"lat": 47.6062, "lon": -122.3321, "income": 105000, "pop": 737000,  "age": 35.2, "employment": 97.1, "urban": 0.96},
    "boston":        {"lat": 42.3601, "lon": -71.0589,  "income": 81000,  "pop": 675000,  "age": 32.4, "employment": 95.8, "urban": 0.97},
    "chennai":       {"lat": 13.0827, "lon": 80.2707,   "income": 45000,  "pop": 7100000, "age": 31.5, "employment": 91.0, "urban": 0.94},
    "bangalore":     {"lat": 12.9716, "lon": 77.5946,   "income": 65000,  "pop": 8400000, "age": 29.8, "employment": 93.2, "urban": 0.96},
    "mumbai":        {"lat": 19.0760, "lon": 72.8777,   "income": 58000,  "pop": 20700000,"age": 30.5, "employment": 92.0, "urban": 0.98},
    "delhi":         {"lat": 28.7041, "lon": 77.1025,   "income": 52000,  "pop": 19000000,"age": 29.0, "employment": 90.0, "urban": 0.97},
    "hyderabad":     {"lat": 17.3850, "lon": 78.4867,   "income": 55000,  "pop": 8700000, "age": 30.0, "employment": 92.5, "urban": 0.95},
    "salem":         {"lat": 11.6643, "lon": 78.1460,   "income": 35000,  "pop": 900000,  "age": 32.0, "employment": 89.5, "urban": 0.82},
    "coimbatore":    {"lat": 11.0168, "lon": 76.9558,   "income": 40000,  "pop": 1050000, "age": 31.5, "employment": 90.5, "urban": 0.88},
}

# ─── Utility Functions ────────────────────────────────────────────────────────

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate Haversine distance between two coordinate points in km."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

def get_deterministic_hash(seed_str: str) -> float:
    """Return a deterministic float [0,1] from a string seed via SHA-256."""
    h = hashlib.sha256(seed_str.encode()).hexdigest()
    return int(h[:8], 16) / 4294967295.0

def _poi_dedup_key(name: str, lat: float, lon: float) -> str:
    """Bucket key for deduplicating POIs with the same name near the same location."""
    return f"{name.lower().strip()}|{round(lat, 3)}|{round(lon, 3)}"

async def geocode_nominatim(query: str) -> Optional[Tuple[float, float, str]]:
    """Geocode a search query to lat/lon/display_name using Nominatim (OSM)."""
    url = "https://nominatim.openstreetmap.org/search"
    headers = {"User-Agent": "MarketIntelligenceApp/1.0 (contact@example.com)"}
    params = {"q": query, "format": "json", "limit": 1}
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(url, params=params, headers=headers)
        if resp.status_code == 200:
            data = resp.json()
            if data:
                first = data[0]
                return float(first["lat"]), float(first["lon"]), first["display_name"]
    except Exception as e:
        logger.error(f"[Nominatim Geocoding] Failed: {e}")
    return None

# ─── Apify Mapping ────────────────────────────────────────────────────────────

def map_apify_to_competitor_detail(item: Dict[str, Any], center_lat: float, center_lon: float) -> CompetitorDetail:
    """Map raw Apify Google Maps Scraper item to CompetitorDetail schema."""
    name = item.get("title") or "Unnamed Business"
    lat = item.get("location", {}).get("lat")
    lon = item.get("location", {}).get("lng")
    
    # Fallback to center if coords missing
    if lat is None or lon is None:
        lat, lon = center_lat, center_lon
        
    dist_km = haversine_distance(center_lat, center_lon, lat, lon)
    
    # Google rating
    rating = item.get("totalScore")
    rating = float(rating) if rating is not None else 0.0
    
    # Review count
    reviews = item.get("reviewsCount") or 0
    
    address = item.get("address") or "Not Available"
    cat_label = item.get("categoryName") or "Business"
    phone = item.get("phone") or "Not Available"
    website = item.get("website") or "Not Available"
    google_url = item.get("url") or "Not Available"
    
    # Opening hours conversion
    opening_hours_str = "Not Available"
    opening_time = "Not Available"
    closing_time = "Not Available"
    op_hours_raw = item.get("openingHours")
    if op_hours_raw:
        if isinstance(op_hours_raw, list):
            opening_hours_str = "; ".join([f"{day.get('day', '')}: {day.get('hours', '')}" for day in op_hours_raw if isinstance(day, dict)])
            for day_info in op_hours_raw:
                if isinstance(day_info, dict):
                    hours_str = day_info.get("hours", "")
                    if hours_str and "to" in hours_str:
                        parts = hours_str.split("to")
                        if len(parts) == 2:
                            opening_time = parts[0].strip()
                            closing_time = parts[1].strip()
                            break
        else:
            opening_hours_str = str(op_hours_raw)
            
    # Status check
    status = "Unknown"
    if item.get("permanentlyClosed") or item.get("temporarilyClosed"):
        status = "Closed"
    elif op_hours_raw:
        status = "Open"

    brand = item.get("brand")
    operator = item.get("operator")
    
    tags = {
        "apify_category": cat_label,
        "place_id": item.get("placeId"),
    }

    return CompetitorDetail(
        name=name,
        category=cat_label,
        latitude=lat,
        longitude=lon,
        rating=rating,
        user_ratings_total=reviews,
        price_level=item.get("priceLevel", 2) or 2,
        address=address,
        distance=round(dist_km, 3),
        phone=phone,
        website=website,
        google_maps_url=google_url,
        opening_hours=opening_hours_str,
        opening_time=opening_time,
        closing_time=closing_time,
        status=status,
        brand=brand,
        operator=operator,
        tags=tags
    )
# ─── Main Analysis Engine ─────────────────────────────────────────────────────

async def generate_market_data(
    category: str,
    location_name: str,
    lat: float,
    lon: float,
    radius: float,
    limit: int = 15
) -> Dict[str, Any]:
    """
    Full pipeline:
      1. Nominatim Geocoding (convert address to lat/lon & display name using OpenStreetMap)
      2. Apify Google Maps Scraper (fetch competitors and nearby supporting POIs)
      3. Demographic computation (seeded cities or hash-based)
      4. Market score computation
      5. Group and structure POIs into 11 lists
      6. Return structured dict for the AI advisor
    """
    import urllib.parse
    
    # ── Step 1: Nominatim Geocoding ───────────────────────────────────────────
    fallback_presets = {
        "chennai": (13.0827, 80.2707, "Chennai, Tamil Nadu, India"),
        "coimbatore": (11.0168, 76.9558, "Coimbatore, Tamil Nadu, India"),
        "madurai": (9.9252, 78.1198, "Madurai, Tamil Nadu, India"),
        "trichy": (10.7905, 78.7047, "Trichy, Tamil Nadu, India"),
        "tiruchirappalli": (10.7905, 78.7047, "Trichy, Tamil Nadu, India"),
        "salem": (11.6643, 78.1460, "Salem, Tamil Nadu, India"),
        "tirunelveli": (8.7139, 77.7567, "Tirunelveli, Tamil Nadu, India"),
        "vellore": (12.9165, 79.1325, "Vellore, Tamil Nadu, India"),
        "hosur": (12.7409, 77.8253, "Hosur, Tamil Nadu, India")
    }

    if location_name and location_name.strip():
        try:
            res = await geocode_nominatim(location_name.strip())
            if res:
                lat, lon, location_name = res
            else:
                # Fallback presets check if no search results returned
                query_lower = location_name.lower()
                matched_key = None
                for key in fallback_presets:
                    if key in query_lower:
                        matched_key = key
                        break
                if matched_key:
                    lat, lon, location_name = fallback_presets[matched_key]
                else:
                    raise ValueError(f"Location '{location_name}' was not found. "
                                     "Please try a more specific name (e.g. 'Salem, Tamil Nadu').")
        except ValueError:
            raise
        except Exception as e:
            # Fallback presets check on connection error
            query_lower = location_name.lower()
            matched_key = None
            for key in fallback_presets:
                if key in query_lower:
                    matched_key = key
                    break
            if matched_key:
                lat, lon, location_name = fallback_presets[matched_key]
            else:
                print(f"[WARN] Nominatim geocoding failed: {e}")

    fallback_city = location_name.split(",")[0].strip()

    # ── Step 2: Demographics ──────────────────────────────────────────────────
    # Clean up demographics / set to zero/empty since we do not return fake demographic values
    demographics = DemographicsDetail(
        population=0,
        household_count=0,
        median_income=0.0,
        employment_rate=0.0,
        median_age=0.0,
        urban_ratio=0.0,
    )

    # ── Step 3: Places and Anchors Fetching ───────────────────────────────────
    from backend.services.apify_service import fetch_apify_businesses, fetch_apify_nearby_places

    logger.info(
        f"[Engine Pipeline] Launching concurrent fetching: Apify Competitors + Apify Nearby Places near ({lat:.4f}, {lon:.4f})"
    )

    # Capped direct competitors at 10 items
    apify_task = fetch_apify_businesses(category, lat, lon, radius, max_places=10)
    # Capped nearby supporting places at 5 items
    anchors_task = fetch_apify_nearby_places(lat, lon, radius)

    try:
        results = await asyncio.gather(apify_task, anchors_task, return_exceptions=True)
        apify_items = results[0] if not isinstance(results[0], Exception) else []
        nearby_items_raw = results[1] if not isinstance(results[1], Exception) else []
    except Exception as exc:
        logger.error(f"[Engine Pipeline] Concurrent fetching failed: {exc}")
        apify_items = []
        nearby_items_raw = []

    competitors: List[CompetitorDetail] = []
    poi_summary: Dict[str, int] = {}

    if apify_items:
        parsed_pois = [
            map_apify_to_competitor_detail(item, lat, lon)
            for item in apify_items
        ]
        
        seen_keys = set()
        deduped_pois = []
        for p in parsed_pois:
            if not p.name:
                continue
            key = _poi_dedup_key(p.name, p.latitude, p.longitude)
            if key not in seen_keys:
                seen_keys.add(key)
                deduped_pois.append(p)
                
        # Limit to 10 competitors sorted by distance
        deduped_pois.sort(key=lambda x: x.distance)
        competitors = deduped_pois[:10]
        
        for p in competitors:
            poi_summary[p.category] = poi_summary.get(p.category, 0) + 1

    healthcare_pois = []
    education_pois = []
    transport_pois = []
    financial_pois = []
    commercial_pois = []
    other_pois = []

    # Map raw Apify nearby items
    for item in nearby_items_raw:
        poi = map_apify_to_competitor_detail(item, lat, lon)
        cat_lower = poi.category.lower()
        if any(h in cat_lower for h in ["hospital", "clinic", "health", "medical"]):
            healthcare_pois.append(poi)
        elif any(e in cat_lower for e in ["school", "college", "university", "kindergarten", "academy", "education"]):
            education_pois.append(poi)
        elif any(t in cat_lower for t in ["station", "stop", "transit", "railway", "bus", "metro"]):
            transport_pois.append(poi)
        elif any(f in cat_lower for f in ["bank", "atm", "finance"]):
            financial_pois.append(poi)
        elif any(s in cat_lower for s in ["shop", "store", "mall", "market", "shopping"]):
            commercial_pois.append(poi)
        else:
            other_pois.append(poi)

    all_nearby_pois = healthcare_pois + education_pois + transport_pois + financial_pois + commercial_pois + other_pois
    
    # Deduplicate by name and location
    seen_nearby_keys = set()
    deduped_nearby = []
    for p in all_nearby_pois:
        key = _poi_dedup_key(p.name, p.latitude, p.longitude)
        if key not in seen_nearby_keys:
            seen_nearby_keys.add(key)
            deduped_nearby.append(p)

    # Sort nearby places prioritizing: Schools, Colleges, Universities, Hospitals, Banks, Transport
    def get_poi_priority(p):
        cat = p.category.lower()
        if any(w in cat for w in ["school", "college", "university", "academy", "education"]):
            return 1  # highest priority
        elif any(w in cat for w in ["hospital", "clinic", "medical", "health"]):
            return 2
        elif any(w in cat for w in ["bank", "atm", "finance"]):
            return 3
        elif any(w in cat for w in ["station", "stop", "transit", "bus", "railway", "metro"]):
            return 4
        return 5  # lowest priority

    deduped_nearby.sort(key=lambda x: (get_poi_priority(x), x.distance))
    selected_nearby = deduped_nearby[:5]

    healthcare_pois_final = []
    education_pois_final = []
    transport_pois_final = []
    financial_pois_final = []
    commercial_pois_final = []
    other_pois_final = []

    for poi in selected_nearby:
        cat_lower = poi.category.lower()
        if any(h in cat_lower for h in ["hospital", "clinic", "health", "medical"]):
            healthcare_pois_final.append(poi)
        elif any(e in cat_lower for e in ["school", "college", "university", "kindergarten", "academy", "education"]):
            education_pois_final.append(poi)
        elif any(t in cat_lower for t in ["station", "stop", "transit", "railway", "bus", "metro"]):
            transport_pois_final.append(poi)
        elif any(f in cat_lower for f in ["bank", "atm", "finance"]):
            financial_pois_final.append(poi)
        elif any(s in cat_lower for s in ["shop", "store", "mall", "market", "shopping"]):
            commercial_pois_final.append(poi)
        else:
            other_pois_final.append(poi)

    # Build categorized POIs dict
    categorized_pois = {
        "competitors": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in competitors
        ],
        "supporting_businesses": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in other_pois_final
        ],
        "healthcare": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in healthcare_pois_final
        ],
        "education": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in education_pois_final
        ],
        "transportation": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in transport_pois_final
        ],
        "financial_services": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in financial_pois_final
        ],
        "commercial": [
            item.model_dump() if hasattr(item, "model_dump") else item.dict() if hasattr(item, "dict") else item
            for item in commercial_pois_final
        ],
        "residential": [],
        "government": [],
        "tourism": []
    }

    # Add POI counts to summary
    for p in selected_nearby:
        poi_summary[p.category] = poi_summary.get(p.category, 0) + 1

    # ── Step 4: Market Scores ─────────────────────────────────────────────────
    # We calculate indices based purely on actual competitor count and nearby anchor counts.
    num_competitors = len(competitors)
    num_education = len(education_pois_final)
    num_healthcare = len(healthcare_pois_final)
    num_transport = len(transport_pois_final)
    num_financial = len(financial_pois_final)

    total_demand_anchors = num_education + num_healthcare + num_transport + num_financial
    min_distance = min([c.distance for c in competitors]) if competitors else radius

    # Demand Score represents presence of traffic drivers (schools, hospitals, etc.)
    # If there are anchors, demand is high; if none, it sits at a conservative base.
    demand_score = min(98.0, max(15.0, 25.0 + total_demand_anchors * 12.0))

    # Competition Score is higher with more competitors and closer proximity
    comp_factor = num_competitors * 7.5
    proximity_factor = (1.0 - (min_distance / radius)) * 25.0 if competitors else 0.0
    competition_score = min(98.0, max(10.0, 10.0 + comp_factor + proximity_factor))

    opportunity_gap = demand_score - competition_score
    market_saturation = min(100.0, max(5.0, num_competitors * 10.0))

    demand_supply = DemandSupplyDetail(
        demand_index=round(demand_score, 1),
        supply_index=round(competition_score, 1),
        opportunity_gap=round(opportunity_gap, 1),
        market_saturation=round(market_saturation, 1),
    )

    growth_potential = min(99.0, max(20.0, 30.0 + (num_education + num_transport) * 15.0))
    pop_score = min(98.0, max(10.0, 20.0 + total_demand_anchors * 12.0))
    opp_score = min(98.0, max(12.0, demand_score * 1.3 - competition_score * 0.6 + growth_potential * 0.3))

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
        "category":      category,
        "location_name": location_name,
        "latitude":      lat,
        "longitude":     lon,
        "radius":        radius,
        "scores":        scores,
        "competitors":   competitors,
        "demographics":  demographics,
        "demand_supply": demand_supply,
        "poi_summary":   poi_summary,
        "categorized_pois": categorized_pois,
    }
