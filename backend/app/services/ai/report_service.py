import json
import logging
from typing import Dict, Any, List
from backend.app.services.ai.groq_service import call_groq_api
from backend.app.services.ai.prompt_builder import (
    build_market_summary_prompt,
    build_business_recommendation_prompt,
    build_report_prompt,
    build_structured_analysis_prompt,
    build_comparison_prompt
)

logger = logging.getLogger("report_service")

def generate_market_summary(
    opp_score: int,
    demand_score: int,
    competition_score: int,
    population: int,
    income: float,
    business_type: str
) -> str:
    messages = build_market_summary_prompt(
        opp_score=opp_score,
        demand_score=demand_score,
        competition_score=competition_score,
        population=population,
        income=income,
        business_type=business_type
    )
    return call_groq_api(messages, temperature=0.2)

def generate_business_recommendation(metrics: Dict[str, Any]) -> str:
    messages = build_business_recommendation_prompt(metrics)
    return call_groq_api(messages, temperature=0.2)

def generate_report(metrics: Dict[str, Any]) -> str:
    metrics_copy = dict(metrics)
    if "competitors" in metrics_copy and isinstance(metrics_copy["competitors"], list):
        sorted_comps = sorted(metrics_copy["competitors"], key=lambda x: x.get("distance", 9999) if isinstance(x, dict) else 9999)
        metrics_copy["competitors"] = sorted_comps[:35]
    messages = build_report_prompt(metrics_copy)
    return call_groq_api(messages, temperature=0.3)

def sanitize_poi_for_llm(poi: Any) -> Dict[str, Any]:
    if not poi:
        return {}
    if not isinstance(poi, dict):
        return {}
    props = poi.get("properties", {}) or {}
    return {
        "name": props.get("name", "Unnamed POI"),
        "categories": props.get("categories", []),
        "distance": poi.get("distance", 9999),
        "lat": poi.get("lat"),
        "lon": poi.get("lon")
    }

def clean_and_repair_json_string(content: str) -> str:
    content = content.strip()
    if content.startswith("```json"):
        content = content[7:]
    elif content.startswith("```"):
        content = content[3:]
    if content.endswith("```"):
        content = content[:-3]
    content = content.strip()
    
    # Check if the JSON is missing closing brace(s) due to truncation
    if not content.endswith("}"):
        # Count unescaped quotes to check if we are inside a string
        quotes_count = 0
        escaped = False
        for char in content:
            if char == '\\':
                escaped = not escaped
            elif char == '"':
                if not escaped:
                    quotes_count += 1
                escaped = False
            else:
                escaped = False
        
        # If quotes_count is odd, the string was truncated inside a double quote
        if quotes_count % 2 != 0:
            content += '"'
        
        # Track and close open brackets
        open_braces = []
        in_string = False
        escaped = False
        for char in content:
            if char == '\\':
                escaped = not escaped
            elif char == '"':
                if not escaped:
                    in_string = not in_string
                escaped = False
            elif not in_string:
                if char in ('{', '['):
                    open_braces.append(char)
                elif char in ('}', ']'):
                    if open_braces:
                        open_braces.pop()
                escaped = False
            else:
                escaped = False
                
        # Append missing closing brackets in reverse order
        for brace in reversed(open_braces):
            if brace == '{':
                content += '}'
            elif brace == '[':
                content += ']'
                
    return content.strip()

def generate_structured_analysis(metrics: Dict[str, Any]) -> Dict[str, Any]:
    raw_categorized = metrics.get("categorized_pois", {}) or {}
    sanitized_categorized = {}
    for group, pois in raw_categorized.items():
        if isinstance(pois, list):
            # Sort by distance and cap at top 5 closest POIs to fit within Groq's 6,000 TPM limit
            sorted_pois = sorted(pois, key=lambda x: x.get("distance", 9999) if isinstance(x, dict) else 9999)
            sanitized_categorized[group] = [sanitize_poi_for_llm(p) for p in sorted_pois[:5]]
        else:
            sanitized_categorized[group] = pois

    messages = build_structured_analysis_prompt(metrics, sanitized_categorized)
    
    raw_json_str = call_groq_api(messages, temperature=0.1, max_completion_tokens=2048)
    clean_json_str = clean_and_repair_json_string(raw_json_str)

    try:
        result = json.loads(clean_json_str, strict=False)
        return result
    except Exception as e:
        logger.error(f"Failed to parse structured JSON response from Groq: {str(e)}. Content was:\n{clean_json_str}")
        raise e

def generate_comparison_analysis(category: str, metrics_a: Dict[str, Any], metrics_b: Dict[str, Any]) -> Dict[str, Any]:
    messages = build_comparison_prompt(category, metrics_a, metrics_b)
    raw_json_str = call_groq_api(messages, temperature=0.2, max_completion_tokens=3000)
    clean_json_str = clean_and_repair_json_string(raw_json_str)
    try:
        return json.loads(clean_json_str, strict=False)
    except Exception as e:
        logger.error(f"Failed to parse comparison JSON response from Groq: {str(e)}. Content was:\n{clean_json_str}")
        return {
            "recommended_location": metrics_a.get("location_name", "Location A"),
            "confidence": 80,
            "explanation": f"Failed to parse comparison report cleanly. Location A has suitability {metrics_a.get('scores', {}).get('opportunity_score')}% vs Location B's {metrics_b.get('scores', {}).get('opportunity_score')}%.",
            "report": "## Executive Summary\nFailed to parse full AI comparison response. Please check server logs."
        }
