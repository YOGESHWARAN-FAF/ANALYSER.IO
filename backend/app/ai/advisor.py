import os
import json
import logging
from typing import Dict, Any, List, Optional
from backend.app.cache.connection import get_cache

# Import the new Groq modular services
from backend.app.services.ai.chat_service import ai_chat
from backend.app.services.ai.report_service import (
    generate_market_summary,
    generate_business_recommendation,
    generate_report,
    generate_structured_analysis,
    generate_comparison_analysis
)

logger = logging.getLogger("ai_advisor")

class OpenRouterException(Exception):
    """Retained for compatibility with legacy exception wrappers."""
    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        self.message = message
        super().__init__(message)


def generate_local_ai_report(category: str, location: str, scores: Dict[str, Any], demographics: Dict[str, Any], demand_supply: Dict[str, Any], competitors: List[Dict[str, Any]]) -> str:
    """Generate a highly detailed analytical report without calling Groq (Local fallback)."""
    opp_score = scores.get("opportunity_score", 50)
    risk_level = scores.get("risk_level", "Medium")
    comp_score = scores.get("competition_score", 50)
    demand_score = scores.get("demand_score", 50)
    
    saturation = demand_supply.get("market_saturation", 50)
    gap = demand_supply.get("opportunity_gap", 0)
    
    avg_rating = sum(c.get("rating", 0) for c in competitors) / len(competitors) if competitors else 0.0
    
    verdict = ""
    if opp_score >= 70:
        verdict = f"**Strong Buy/Go-Ahead**: The metrics for a new **{category}** in **{location}** are highly favorable."
    elif opp_score <= 45:
        verdict = f"**High Caution**: Launching a **{category}** in this zone carries high risk."
    else:
        verdict = f"**Niche/Differentiated Play**: The area exhibits moderate potential."

    competitor_insights = f"There are {len(competitors)} active competitors in the region, with average rating {avg_rating:.1f}/5."

    return f"""# Executive Market Report: {category.capitalize()} in {location}
## 1. Summary
Overall opportunity score is {opp_score}/100 with a {risk_level} risk level.
{verdict}

## 2. Supply & Demand
Saturation: {saturation}% | Gap: {gap}
{competitor_insights}
"""


def get_fallback_ai_analysis(metrics: Dict[str, Any]) -> Dict[str, Any]:
    """Offline local fallback analysis structure."""
    scores = metrics.get("scores", {}) or {}
    opp_score = scores.get("opportunity_score", 70)
    risk_lvl = scores.get("risk_level", "Medium")
    cat = metrics.get("category", "Business")
    loc = metrics.get("location_name", "Zone").split(",")[0]
    
    swot_dict = {
        "strengths": ["Strong micro-location suitability", "Favorable anchor positioning"],
        "weaknesses": ["Proximity constraints of near competitors"],
        "opportunities": ["Extended timing options and premium differentiation"],
        "threats": ["Competitor pricing and service models"]
    }
    
    financials = {
        "expected_monthly_revenue": "N/A - Financial projections disabled",
        "estimated_initial_investment": "N/A",
        "break_even_period": "N/A",
        "expected_yearly_revenue": "N/A",
        "expected_monthly_profit": "N/A",
        "expected_rent": "N/A",
        "operational_cost": "N/A",
        "marketing_cost": "N/A",
        "roi": "N/A"
    }
    
    return {
        "overall_score": int(opp_score),
        "success_probability": f"{int(opp_score - 5)}%",
        "financial_analysis": financials,
        "swot": swot_dict,
        "recommendations": [f"Optimize location for {cat}", "Differentiate services relative to direct competitors"],
        "suitability_score": int(opp_score),
        "competitor_analysis": f"Competitors found: {len(metrics.get('competitors', []))}",
        "market_saturation": f"{risk_lvl} saturation.",
        "population_opportunity": "Proximity analysis shows strong potential based on nearby anchor traffic.",
        "traffic_opportunity": "Commuter flow accessible.",
        "accessibility_score": int(opp_score - 5),
        "swot_analysis": swot_dict,
        "expected_monthly_revenue": financials["expected_monthly_revenue"],
        "estimated_initial_investment": financials["estimated_initial_investment"],
        "break_even_period": financials["break_even_period"],
        "risk_level": risk_lvl,
        "top_5_business_recommendations": [f"Launch {cat} outlet", "Develop unique digital booking channels"],
        "growth_potential": int(opp_score + 3),
        "final_recommendation": f"Establish {cat} in {loc}.",
        "executive_summary": f"Feasibility analysis for {cat} in {loc} completed."
    }


async def generate_ai_report_service(metrics: Dict[str, Any]) -> str:
    """
    Generate markdown report using Groq, cached via Redis.
    Cache key: Business Type + Location + Opportunity Score
    """
    category = metrics.get("category", "Business")
    location = metrics.get("location_name", "Selected Location")
    opp_score = metrics.get("scores", {}).get("opportunity_score", 0)

    # Redis Cache integration
    cache_store = await get_cache()
    sanitized_loc = location.lower().replace(" ", "_").replace(",", "_")
    cache_key = f"ai_summary:{category.lower().replace(' ', '_')}:{sanitized_loc}:{opp_score}"

    try:
        cached_val = await cache_store.get(cache_key)
        if cached_val:
            logger.info(f"Loaded cached AI report summary for key: {cache_key}")
            return cached_val
    except Exception as e:
        logger.error(f"Redis cache check failed in generate_ai_report_service: {str(e)}")

    # Request from Groq service
    try:
        report_text = generate_report(metrics)
        
        # Save to cache
        try:
            await cache_store.set(cache_key, report_text, expire=86400) # 24 hours TTL
        except Exception as e:
            logger.error(f"Redis cache set failed in generate_ai_report_service: {str(e)}")
            
        return report_text
    except Exception as e:
        logger.error(f"Failed to generate Groq report: {str(e)}")
        # Raise generic exception to be caught as HTTP 500 in router
        raise e


async def generate_ai_chat_response(
    message: str,
    history: List[Dict[str, str]],
    context: Optional[Dict[str, Any]] = None,
    firebase_analyses: Optional[List[Dict[str, Any]]] = None
) -> str:
    """Respond to user chat questions using Groq API."""
    try:
        return ai_chat(message, history, context, firebase_analyses)
    except Exception as e:
        logger.error(f"Failed to generate Groq chat response: {str(e)}")
        raise e


async def generate_structured_ai_analysis(metrics: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generate structured JSON feasibility analysis using Groq, cached via Redis.
    Cache key: Business Type + Location + Opportunity Score
    """
    category = metrics.get("category", "Business")
    location = metrics.get("location_name", "Selected Location")
    opp_score = metrics.get("scores", {}).get("opportunity_score", 0)

    # Redis Cache integration
    cache_store = await get_cache()
    sanitized_loc = location.lower().replace(" ", "_").replace(",", "_")
    cache_key = f"ai_analysis:{category.lower().replace(' ', '_')}:{sanitized_loc}:{opp_score}"

    try:
        cached_val = await cache_store.get(cache_key)
        if cached_val:
            logger.info(f"Loaded cached AI structured analysis for key: {cache_key}")
            return json.loads(cached_val)
    except Exception as e:
        logger.error(f"Redis cache check failed in generate_structured_ai_analysis: {str(e)}")

    # Request from Groq service
    try:
        parsed_result = generate_structured_analysis(metrics)
        
        # Post-process keys alignment
        if "swot" in parsed_result and "swot_analysis" not in parsed_result:
            parsed_result["swot_analysis"] = parsed_result["swot"]
        if "swot_analysis" in parsed_result and "swot" not in parsed_result:
            parsed_result["swot"] = parsed_result["swot_analysis"]
        if "recommendations" in parsed_result and "top_5_business_recommendations" not in parsed_result:
            parsed_result["top_5_business_recommendations"] = parsed_result["recommendations"]
        if "top_5_business_recommendations" in parsed_result and "recommendations" not in parsed_result:
            parsed_result["recommendations"] = parsed_result["top_5_business_recommendations"]
        if "financial_analysis" in parsed_result:
            fa = parsed_result["financial_analysis"]
            for k in ["expected_monthly_revenue", "estimated_initial_investment", "break_even_period"]:
                if k in fa and k not in parsed_result:
                    parsed_result[k] = fa[k]
        if "overall_score" in parsed_result and "suitability_score" not in parsed_result:
            parsed_result["suitability_score"] = parsed_result["overall_score"]
        if "overall_score" in parsed_result and "growth_potential" not in parsed_result:
            parsed_result["growth_potential"] = parsed_result["overall_score"] + 3

        # Save to cache
        try:
            await cache_store.set(cache_key, json.dumps(parsed_result), expire=86400) # 24 hours TTL
        except Exception as e:
            logger.error(f"Redis cache set failed in generate_structured_ai_analysis: {str(e)}")

        return parsed_result
    except Exception as e:
        logger.error(f"Failed to generate structured Groq analysis: {str(e)}")
        raise e


async def generate_ai_comparison_service(category: str, metrics_a: Dict[str, Any], metrics_b: Dict[str, Any]) -> Dict[str, Any]:
    """Compare two location metrics and return comparative AI analysis using Groq."""
    cache_store = await get_cache()
    opp_a = metrics_a.get("scores", {}).get("opportunity_score", 0)
    opp_b = metrics_b.get("scores", {}).get("opportunity_score", 0)
    loc_a_san = metrics_a.get("location_name", "A").lower().replace(" ", "_").replace(",", "_")
    loc_b_san = metrics_b.get("location_name", "B").lower().replace(" ", "_").replace(",", "_")
    
    cache_key = f"ai_comparison:{category.lower().replace(' ', '_')}:{loc_a_san}:{opp_a}:{loc_b_san}:{opp_b}"
    
    try:
        cached_val = await cache_store.get(cache_key)
        if cached_val:
            logger.info(f"Loaded cached AI comparison for key: {cache_key}")
            return json.loads(cached_val)
    except Exception as e:
        logger.error(f"Redis get failed in generate_ai_comparison_service: {str(e)}")

    try:
        result = generate_comparison_analysis(category, metrics_a, metrics_b)
        try:
            await cache_store.set(cache_key, json.dumps(result), expire=86400)
        except Exception as e:
            logger.error(f"Redis set failed in generate_ai_comparison_service: {str(e)}")
        return result
    except Exception as e:
        logger.error(f"Failed to generate structured Groq comparison: {str(e)}")
        raise e

