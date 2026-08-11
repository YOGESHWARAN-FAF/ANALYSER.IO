import json
from typing import Dict, Any, List

SYSTEM_PROMPT = """You are an expert Market Research Consultant.

You only explain backend analytics.

Never invent statistics.

Never fabricate numbers.

Use only the values supplied by the backend.

Provide concise, professional business recommendations.

Suggest improvements where appropriate.

Keep responses practical and investor-friendly."""

def build_messages(system_content: str, user_content: str) -> List[Dict[str, str]]:
    return [
        {"role": "system", "content": system_content},
        {"role": "user", "content": user_content}
    ]

def build_market_summary_prompt(
    opp_score: int,
    demand_score: int,
    competition_score: int,
    business_type: str
) -> List[Dict[str, str]]:
    user_content = (
        f"Generate a professional Executive Summary for a {business_type} venture based on the following backend analytics:\n"
        f" - Opportunity Score: {opp_score}/100\n"
        f" - Demand Score: {demand_score}/100\n"
        f" - Competition Score: {competition_score}/100\n\n"
        f"Keep the summary realistic, concise, and focused on target customers."
    )
    return build_messages(SYSTEM_PROMPT, user_content)
 
def build_business_recommendation_prompt(
    metrics: Dict[str, Any]
) -> List[Dict[str, str]]:
    user_content = (
        f"Analyze this location for opening a {metrics.get('category', 'business')} (Venture Name: {metrics.get('business_name', 'N/A')}).\n"
        f"Metrics:\n"
        f" - Opportunity Score: {metrics.get('scores', {}).get('opportunity_score', 'N/A')}/100\n"
        f" - Demand Score: {metrics.get('scores', {}).get('demand_score', 'N/A')}/100\n"
        f" - Competition Score: {metrics.get('scores', {}).get('competition_score', 'N/A')}/100\n"
        f" - Competitors count: {len(metrics.get('competitors', []))}\n\n"
        f"Return a structured recommendation outlining:\n"
        f"1. Best Business fit\n"
        f"2. Core Risks\n"
        f"3. Practical Expansion Suggestions\n"
        f"4. Strategic Competitive Advantage"
    )
    return build_messages(SYSTEM_PROMPT, user_content)

def build_chat_prompt(
    message: str,
    history: List[Dict[str, str]],
    context: Dict[str, Any] = None,
    firebase_analyses: List[Dict[str, Any]] = None
) -> List[Dict[str, str]]:
    # Build rich system prompt with grounding context
    system_parts = [SYSTEM_PROMPT]
    
    if firebase_analyses and len(firebase_analyses) > 0:
        system_parts.append(f"\n\nYou have access to {len(firebase_analyses)} past market analyses performed by this user:")
        for idx, item in enumerate(firebase_analyses[:10]):
            cat_name = item.get("category", "Unknown")
            loc_name = item.get("location_name", "Unknown Area").split(",")[0]
            scores = item.get("scores", {})
            opp = scores.get("opportunity_score", "N/A")
            dem = item.get("demographics", {})
            pop = dem.get("population", "N/A")
            system_parts.append(
                f" {idx + 1}. Location: {loc_name} | Business Category: {cat_name} | "
                f"Opportunity Score: {opp}/100 | Population: {pop}"
            )
        system_parts.append("\nUse this data to give specific, personalized answers. Reference exact location names and scores when relevant.")

    if context:
        cat = context.get("category", "Business")
        loc = context.get("locationName", "Local Area")
        scores = context.get("scores", {}) or {}
        system_parts.append(f"\n\nCurrent context: {cat} in {loc} | Score: {scores.get('opportunity_score', 'N/A')}/100 | Risk: {scores.get('risk_level', 'N/A')}")

    system_instr = "\n".join(system_parts)
    
    messages = [{"role": "system", "content": system_instr}]
    # Append conversation history
    for chat_record in history:
        # Convert DB role to Groq roles ('user' or 'assistant')
        role = "user" if chat_record.get("sender") == "user" else "assistant"
        messages.append({"role": role, "content": chat_record.get("message", "")})
        
    messages.append({"role": "user", "content": message})
    return messages

def build_report_prompt(
    metrics: Dict[str, Any]
) -> List[Dict[str, str]]:
    user_content = (
        f"Generate a comprehensive Venture Feasibility Report for {metrics.get('business_name', 'My Expansion Venture')} ({metrics.get('category', 'Business')}) located at {metrics.get('location_name', 'Tamil Nadu')}.\n"
        f"Ground your analysis strictly on these numbers:\n"
        f" - Opportunity Score: {metrics.get('scores', {}).get('opportunity_score', 'N/A')}/100\n"
        f" - Demand Score: {metrics.get('scores', {}).get('demand_score', 'N/A')}/100\n"
        f" - Competition Score: {metrics.get('scores', {}).get('competition_score', 'N/A')}/100\n"
        f" - Competitors Detected: {len(metrics.get('competitors', []))}\n\n"
        f"Ensure you outline:\n"
        f"1. Executive Summary\n"
        f"2. Opportunity Analysis\n"
        f"3. Identified Risks\n"
        f"4. Strengths & Weaknesses (SWOT)\n"
        f"5. Recommended Operations & Business Strategy\n"
        f"Format the output in clean, readable markdown paragraphs written in {metrics.get('language', 'English')}."
    )
    return build_messages(SYSTEM_PROMPT, user_content)

def build_structured_analysis_prompt(
    metrics: Dict[str, Any],
    sanitized_categorized: Dict[str, Any]
) -> List[Dict[str, str]]:
    payload = {
        "user_inputs": {
            "business_name": metrics.get("business_name"),
            "business_category": metrics.get("category"),
            "target_customer": metrics.get("target_customer"),
            "budget": metrics.get("budget"),
            "business_size": metrics.get("business_size"),
            "search_radius_km": metrics.get("radius"),
            "operating_hours": metrics.get("operating_hours"),
            "location_name": metrics.get("location_name"),
            "latitude": metrics.get("latitude"),
            "longitude": metrics.get("longitude")
        },
        "categorized_pois": sanitized_categorized
    }

    json_schema = (
        "{\n"
        '  "overall_score": <integer 0-100>,\n'
        '  "success_probability": "<percentage e.g. 85%>",\n'
        '  "financial_analysis": {\n'
        '    "expected_monthly_revenue": "<INR estimate e.g. ₹5L - ₹8L /mo>",\n'
        '    "estimated_initial_investment": "<INR estimate e.g. ₹20L - ₹35L>",\n'
        '    "break_even_period": "<e.g. 12-18 months>",\n'
        '    "expected_yearly_revenue": "<INR estimate>",\n'
        '    "expected_monthly_profit": "<INR estimate>",\n'
        '    "expected_rent": "<INR estimate>",\n'
        '    "operational_cost": "<INR estimate>",\n'
        '    "marketing_cost": "<INR estimate>",\n'
        '    "roi": "<ROI analysis statement>"\n'
        "  },\n"
        '  "swot": {\n'
        '    "strengths":     ["<3+ specific strengths>"],\n'
        '    "weaknesses":    ["<3+ specific weaknesses>"],\n'
        '    "opportunities": ["<3+ market gaps>"],\n'
        '    "threats":       ["<3+ threats>"]\n'
        "  },\n"
        '  "recommendations": [\n'
        '    "<Specific recommendation 1>", "<Recommendation 2>", "<Recommendation 3>", "<Recommendation 4>", "<Recommendation 5>"\n'
        "  ],\n"
        '  "suitability_score": <integer 0-100>,\n'
        '  "competitor_analysis": "<detailed text about specific competitors found, their categories, density, distance distribution>",\n'
        '  "market_saturation": "<Low|Medium|High + explanation referencing competitor density>",\n'
        '  "population_opportunity": "<customer base size and purchasing power analysis>",\n'
        '  "traffic_opportunity": "<pedestrian/vehicle flow estimation based on nearby transport POIs>",\n'
        '  "accessibility_score": <integer 0-100>,\n'
        '  "swot_analysis": {\n'
        '    "strengths":     ["<copy of swot.strengths>"],\n'
        '    "weaknesses":    ["<copy of swot.weaknesses>"],\n'
        '    "opportunities": ["<copy of swot.opportunities>"],\n'
        '    "threats":       ["<copy of swot.threats>"]\n'
        '  },\n'
        '  "expected_monthly_revenue": "<copy of financial_analysis.expected_monthly_revenue>",\n'
        '  "estimated_initial_investment": "<copy of financial_analysis.estimated_initial_investment>",\n'
        '  "break_even_period": "<copy of financial_analysis.break_even_period>",\n'
        '  "risk_level": "<Low|Medium|High>",\n'
        '  "top_5_business_recommendations": [\n'
        '    "<copy of recommendations[0]>", "<recommendations[1]>", "<recommendations[2]>", "<recommendations[3]>", "<recommendations[4]>"\n'
        '  ],\n'
        '  "growth_potential": <integer 0-100>,\n'
        '  "final_recommendation": "<2-3 sentence actionable conclusion>",\n'
        '  "executive_summary": "<comprehensive overview of overall market condition, suitability, and highlights>",\n'
        '  "competitor_overview": {\n'
        '    "count": <integer competitor count>,\n'
        '    "avg_rating": <float average rating or 0.0 if none>,\n'
        '    "avg_review_count": <float average reviews or 0.0 if none>,\n'
        '    "strongest_competitor": "<name of strongest competitor and why based on ratings/reviews/locations>",\n'
        '    "competition_level": "<Low|Medium|High>"\n'
        '  },\n'
        '  "competitor_operating_hours_analysis": {\n'
        '    "common_opening_time": "<common opening time e.g. 9:00 AM>",\n'
        '    "common_closing_time": "<common closing time e.g. 10:00 PM>",\n'
        '    "early_opening_competitors": ["<names of competitors that open earlier than usual or state None if none>"],\n'
        '    "late_closing_competitors": ["<names of competitors that close later than usual or state None if none>"],\n'
        '    "possible_operating_hour_gaps": "<analysis of closed gaps, e.g. does opening earlier or closing later create an opportunity?>"\n'
        '  },\n'
        '  "nearby_place_impact": {\n'
        '    "schools_colleges_impact": "<how nearby schools and colleges generate customer demand>",\n'
        '    "hospitals_impact": "<how nearby hospitals affect customer demand>",\n'
        '    "banks_impact": "<how nearby banks affect customer demand>",\n'
        '    "transport_facilities_impact": "<how nearby bus/railway stations generate foot traffic>",\n'
        '    "shopping_areas_impact": "<how nearby shopping areas affect customer demand>"\n'
        '  },\n'
        '  "predicted_business_outcome": {\n'
        '    "positive_opportunities": ["<opportunities>"],\n'
        '    "competition_risks": ["<competition risks>"],\n'
        '    "customer_potential": "<customer potential analysis>",\n'
        '    "possible_challenges": ["<possible challenges>"],\n'
        '    "growth_potential": "<growth potential narrative (present as possibility, not guaranteed)>"\n'
        '  },\n'
        '  "recommended_strategy": {\n'
        '    "opening_time": "<recommended opening time>",\n'
        '    "closing_time": "<recommended closing time>",\n'
        '    "target_customers": ["<target cohorts>"],\n'
        '    "pricing_strategy": "<recommended pricing strategy>",\n'
        '    "business_differentiation": "<how the proposed business can differentiate>",\n'
        '    "services": ["<recommended services to offer>"],\n'
        '    "marketing": ["<marketing and competitive tactics>"],\n'
        '    "competitive_advantages": ["<advantages to build>"]\n'
        '  },\n'
        '  "final_verdict": {\n'
        '    "suitability": "<High|Medium|Low>",\n'
        '    "recommendation": "<Recommended|Recommended with Improvements|High Risk>",\n'
        '    "confidence_score": <integer 0-100>,\n'
        '    "explanation": "<clear explanation for the verdict and score>"\n'
        '  }\n'
        "}"
    )

    compact_payload = json.dumps(payload, separators=(',', ':'))

    user_content = (
        f"Senior business location advisor. Analyze the following structured Google Maps POI dataset and user inputs:\n"
        f"DATA:{compact_payload}\n\n"
        f"Your analysis MUST include a detailed geospatial correlation analysis explaining how surrounding infrastructure "
        f"(such as schools, colleges, hospitals, transit, etc., found in categorized_pois under 'education', 'healthcare', 'transportation') "
        f"directly impacts the target customer profiles. Integrate these insights into the 'competitor_analysis', "
        f"'population_opportunity', 'traffic_opportunity', 'executive_summary', 'swot', 'recommendations', "
        f"'competitor_operating_hours_analysis', 'nearby_place_impact', 'predicted_business_outcome', "
        f"'recommended_strategy', and 'final_verdict' fields.\n\n"
        f"IMPORTANT: Use ONLY the information supplied by Apify. Do not invent details. If opening hours, ratings, or "
        f"other info is not available, clearly state that there is insufficient data in the relevant fields.\n\n"
        f"Return ONLY a valid JSON object matching this merged schema. "
        f"Do not include any markdown fences or explanations outside the JSON:\n{json_schema}\n\n"
        f"IMPORTANT: The values of all description/recommendation/summary text fields MUST be written in {metrics.get('language', 'English')}. If the language is not English (e.g. Tamil, Hindi, Telugu, etc.), translate all output texts/descriptions to that language's script, keeping the JSON keys strictly in English."
    )

    return build_messages(SYSTEM_PROMPT, user_content)


def build_comparison_prompt(
    category: str,
    metrics_a: Dict[str, Any],
    metrics_b: Dict[str, Any]
) -> List[Dict[str, str]]:
    loc_a = metrics_a.get("location_name", "Location A")
    loc_b = metrics_b.get("location_name", "Location B")
    
    def clean_competitor(c):
        return {
            "name": c.get("name"),
            "rating": c.get("rating"),
            "reviews": c.get("user_ratings_total") or c.get("reviews"),
            "distance": c.get("distance"),
            "status": c.get("status"),
            "opening_time": c.get("opening_time"),
            "closing_time": c.get("closing_time"),
            "address": c.get("address"),
            "category": c.get("category")
        }

    def clean_poi(p):
        return {
            "name": p.get("name"),
            "category": p.get("category"),
            "rating": p.get("rating"),
            "reviews": p.get("user_ratings_total"),
            "distance": p.get("distance"),
            "address": p.get("address")
        }

    clean_comps_a = [clean_competitor(c) for c in metrics_a.get("competitors", [])[:5]]
    clean_comps_b = [clean_competitor(c) for c in metrics_b.get("competitors", [])[:5]]

    clean_pois_a = {}
    for cat, items in metrics_a.get("categorized_pois", {}).items():
        if isinstance(items, list):
            clean_pois_a[cat] = [clean_poi(i) for i in items[:3]]

    clean_pois_b = {}
    for cat, items in metrics_b.get("categorized_pois", {}).items():
        if isinstance(items, list):
            clean_pois_b[cat] = [clean_poi(i) for i in items[:3]]

    payload = {
        "business_category": category,
        "location_a": {
            "name": loc_a,
            "latitude": metrics_a.get("latitude"),
            "longitude": metrics_a.get("longitude"),
            "radius": metrics_a.get("radius"),
            "scores": metrics_a.get("scores"),
            "demographics": metrics_a.get("demographics"),
            "demand_supply": metrics_a.get("demand_supply"),
            "competitors": clean_comps_a,
            "categorized_pois": clean_pois_a
        },
        "location_b": {
            "name": loc_b,
            "latitude": metrics_b.get("latitude"),
            "longitude": metrics_b.get("longitude"),
            "radius": metrics_b.get("radius"),
            "scores": metrics_b.get("scores"),
            "demographics": metrics_b.get("demographics"),
            "demand_supply": metrics_b.get("demand_supply"),
            "competitors": clean_comps_b,
            "categorized_pois": clean_pois_b
        }
    }

    json_schema = (
        "{\n"
        '  "recommended_location": "Location A or Location B (exact display name)",\n'
        '  "confidence": <integer 0-100>,\n'
        '  "explanation": "A summary of the comparison and verdict decision",\n'
        '  "report": "A complete, beautifully formatted markdown report combining all details",\n'
        '  "executive_summary": "<Explain the overall differences between both locations>",\n'
        '  "location_a_analysis": {\n'
        '    "strengths": ["<strengths>"],\n'
        '    "weaknesses": ["<weaknesses>"],\n'
        '    "competitor_quality": "<analysis>",\n'
        '    "competition_level": "<Low|Medium|High>",\n'
        '    "nearby_schools_colleges": "<analysis>",\n'
        '    "customer_opportunities": ["<opportunities>"],\n'
        '    "risks": ["<risks>"]\n'
        '  },\n'
        '  "location_b_analysis": {\n'
        '    "strengths": ["<strengths>"],\n'
        '    "weaknesses": ["<weaknesses>"],\n'
        '    "competitor_quality": "<analysis>",\n'
        '    "competition_level": "<Low|Medium|High>",\n'
        '    "nearby_schools_colleges": "<analysis>",\n'
        '    "customer_opportunities": ["<opportunities>"],\n'
        '    "risks": ["<risks>"]\n'
        '  },\n'
        '  "competitor_comparison": {\n'
        '    "ratings_reviews": "<analysis>",\n'
        '    "distance": "<analysis>",\n'
        '    "competition_strength": "<analysis>",\n'
        '    "market_saturation": "<analysis>",\n'
        '    "opening_closing_times": "<analysis>",\n'
        '    "stronger_competitors_location": "<Location A or Location B>"\n'
        '  },\n'
        '  "operating_hours_analysis": {\n'
        '    "common_opening_times": "<common opening time e.g. 9:00 AM>",\n'
        '    "common_closing_times": "<common closing time e.g. 10:00 PM>",\n'
        '    "early_opening_competitors": ["<names>"],\n'
        '    "late_closing_competitors": ["<names>"],\n'
        '    "possible_operating_hour_gaps": "<analysis of closed/open gaps>",\n'
        '    "suggested_opening_time": "<time e.g. 8:00 AM>",\n'
        '    "suggested_closing_time": "<time e.g. 11:00 PM>"\n'
        '  },\n'
        '  "nearby_education_impact": {\n'
        '    "schools_influence": "<analysis>",\n'
        '    "colleges_influence": "<analysis>",\n'
        '    "student_potential": "<analysis>",\n'
        '    "suggested_products_services_for_students": ["<items>"]\n'
        '  },\n'
        '  "predicted_business_outcome": {\n'
        '    "location_a_outcome": "<analysis (present as possibility, not guaranteed)>",\n'
        '    "location_b_outcome": "<analysis (present as possibility, not guaranteed)>",\n'
        '    "customer_potential_a": "<analysis>",\n'
        '    "customer_potential_b": "<analysis>",\n'
        '    "competition_risks_a": ["<risks>"],\n'
        '    "competition_risks_b": ["<risks>"],\n'
        '    "growth_opportunities_a": ["<opportunities>"],\n'
        '    "growth_opportunities_b": ["<opportunities>"],\n'
        '    "possible_challenges_a": ["<challenges>"],\n'
        '    "possible_challenges_b": ["<challenges>"]\n'
        '  },\n'
        '  "final_verdict": {\n'
        '    "recommended_location": "Location A or Location B",\n'
        '    "ai_confidence_score": <integer 0-100>,\n'
        '    "market_suitability": "<High|Medium|Low>",\n'
        '    "investment_recommendation": "<Recommended|Recommended with Improvements|High Risk>",\n'
        '    "reasoning": "<explanation why selected location is better>"\n'
        '  }\n'
        "}"
    )

    compact_payload = json.dumps(payload, separators=(',', ':'))

    user_content = (
        f"Senior business location advisor. Compare the following two locations for establishing a {category} business using the complete dataset:\n"
        f"DATA:{compact_payload}\n\n"
        f"Your analysis MUST reason using the complete dataset. Include all competitors, reviews, ratings, distances, opening/closing times, and nearby POIs (schools/colleges).\n"
        f"Integrate these insights into all the comparison and outcome fields. Do not use generic placeholders.\n\n"
        f"Return ONLY a valid JSON object matching this schema. "
        f"Do not include any text, notes, markdown fences, or explanations outside the JSON:\n{json_schema}"
    )

    return build_messages(SYSTEM_PROMPT, user_content)


