import json
import logging
import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database.connection import get_db
from backend.app.authentication.jwt import get_current_user, get_current_user_optional
from backend.app.models.database_models import (
    UserModel, AdvancedLocationAnalysisModel, RentalPropertyModel, PropertyCompetitorDistanceModel
)
from backend.app.models.schemas import (
    AdvancedLocationRequest, AdvancedLocationResponse,
    RentalComparisonRequest, RentalComparisonResponse, RentalPropertyDetail
)
from backend.app.services.advanced_location_agent import run_advanced_location_agent
from backend.app.services.ai.groq_service import call_groq_api

logger = logging.getLogger("advanced_location_router")

router = APIRouter(prefix="/advanced-location", tags=["Advanced Location Finder Agent"])

@router.post("/analyze", response_model=AdvancedLocationResponse)
async def analyze_advanced_locations(
    req: AdvancedLocationRequest,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user_optional)
):
    """
    Launch the AI Advanced Location Finder Agent to find, evaluate, score, and rank
    available commercial rental properties near the analyzed market.
    """
    try:
        res = await run_advanced_location_agent(
            db=db,
            user_id=current_user.id,
            search_id=req.search_id,
            category=req.business_category,
            lat=req.latitude,
            lon=req.longitude,
            radius_km=req.radius_km,
            location_name=req.location_name or "Salem, Tamil Nadu",
            max_rent=req.max_rent,
            min_area=req.min_area
        )
        return res
    except Exception as e:
        logger.error(f"[Advanced Location Agent] Failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Advanced Location Agent execution failed: {str(e)}"
        )

@router.get("/{analysis_id}", response_model=AdvancedLocationResponse)
async def get_advanced_location_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    """Retrieve an existing Advanced Location analysis run by ID."""
    record = db.query(AdvancedLocationAnalysisModel).filter(
        AdvancedLocationAnalysisModel.id == analysis_id
    ).first()

    if not record:
        raise HTTPException(status_code=404, detail="Advanced location analysis not found.")

    if record.analysis_json:
        try:
            return json.loads(record.analysis_json)
        except Exception as e:
            logger.warning(f"Failed to parse analysis_json: {e}")

    raise HTTPException(status_code=500, detail="Unable to retrieve analysis details.")

@router.get("/{analysis_id}/properties")
async def get_filtered_properties(
    analysis_id: int,
    max_rent: Optional[float] = None,
    min_area: Optional[float] = None,
    min_competitor_distance: Optional[float] = None,
    risk_level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    """Retrieve properties for an analysis with optional dynamic filtering."""
    record = db.query(AdvancedLocationAnalysisModel).filter(
        AdvancedLocationAnalysisModel.id == analysis_id
    ).first()

    if not record or not record.analysis_json:
        raise HTTPException(status_code=404, detail="Analysis not found.")

    data = json.loads(record.analysis_json)
    all_props = data.get("all_properties", [])

    filtered = []
    for p in all_props:
        r = p.get("monthly_rent")
        a = p.get("area_sqft")
        c_dist = p.get("road_nearest_competitor", 0)
        p_risk = p.get("score_breakdown", {}).get("risk_level")

        if max_rent and r is not None and r > max_rent:
            continue
        if min_area and a is not None and a < min_area:
            continue
        if min_competitor_distance and c_dist < min_competitor_distance:
            continue
        if risk_level and p_risk and p_risk.lower() != risk_level.lower():
            continue

        filtered.append(p)

    return {
        "analysis_id": analysis_id,
        "count": len(filtered),
        "properties": filtered
    }

@router.post("/compare", response_model=RentalComparisonResponse)
async def compare_rental_properties(
    req: RentalComparisonRequest,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    """
    Compare 2 to 5 selected rental properties side-by-side with Groq AI synthesis.
    """
    record = db.query(AdvancedLocationAnalysisModel).filter(
        AdvancedLocationAnalysisModel.id == req.analysis_id
    ).first()

    if not record or not record.analysis_json:
        raise HTTPException(status_code=404, detail="Analysis not found.")

    data = json.loads(record.analysis_json)
    all_props = data.get("all_properties", [])

    selected = [p for p in all_props if p.get("id") in req.property_ids]

    if not selected:
        raise HTTPException(status_code=400, detail="No matching properties found for comparison.")

    # Build comparison matrix
    matrix = {
        "property_names": [p.get("name") for p in selected],
        "location_scores": [p.get("score_breakdown", {}).get("final_location_score") for p in selected],
        "monthly_rents": [p.get("monthly_rent") for p in selected],
        "areas_sqft": [p.get("area_sqft") for p in selected],
        "nearest_competitor_roads": [p.get("road_nearest_competitor") for p in selected],
        "opportunity_scores": [p.get("score_breakdown", {}).get("market_opportunity") for p in selected],
        "competition_advantages": [p.get("score_breakdown", {}).get("competition_advantage") for p in selected],
        "accessibilities": [p.get("score_breakdown", {}).get("accessibility") for p in selected],
        "risk_levels": [p.get("score_breakdown", {}).get("risk_level") for p in selected]
    }

    # Generate Groq AI Synthesis
    summary_lines = []
    for p in selected:
        r_str = f"₹{p.get('monthly_rent'):,.0f}/mo" if p.get('monthly_rent') else "Rent undisclosed"
        summary_lines.append(
            f"- {p.get('name')}: Score {p.get('score_breakdown', {}).get('final_location_score')}/100, "
            f"Rent {r_str}, Area {p.get('area_sqft')} sqft, "
            f"Nearest Competitor Road Dist: {p.get('road_nearest_competitor')} km, "
            f"Risk: {p.get('score_breakdown', {}).get('risk_level')}"
        )

    prompt = f"""
Compare the following {len(selected)} commercial rental locations for a {data.get('business_category', 'Business')}:
{chr(10).join(summary_lines)}

Write a concise comparison synthesis (3-4 paragraphs) explaining which location wins and why based on competitor separation, rent-to-opportunity ratio, road accessibility, and commercial suitability.
"""
    try:
        ai_synthesis = call_groq_api([{"role": "user", "content": prompt}], temperature=0.3)
    except Exception as e:
        ai_synthesis = f"Location comparison completed. {selected[0].get('name')} offers the highest location score ({selected[0].get('score_breakdown', {}).get('final_location_score')}/100) with strong competitor separation ({selected[0].get('road_nearest_competitor')} km by road)."

    parsed_props = [RentalPropertyDetail(**p) for p in selected]

    return RentalComparisonResponse(
        properties=parsed_props,
        matrix=matrix,
        ai_synthesis=ai_synthesis
    )
