from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- Auth Schemas ---
class UserRegister(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class ForgotPasswordRequest(BaseModel):
    email: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    user: Dict[str, Any]

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class GoogleLoginRequest(BaseModel):
    token: str

# --- User & Settings Schemas ---
class ProfileResponse(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    avatar_url: Optional[str] = None
    search_count: int
    saved_reports_count: int
    created_at: datetime

class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    avatar_url: Optional[str] = None

class UserSettingsResponse(BaseModel):
    theme: str
    language: str
    distance_unit: str
    notifications_enabled: bool

class UserSettingsUpdateRequest(BaseModel):
    theme: Optional[str] = None
    language: Optional[str] = None
    distance_unit: Optional[str] = None
    notifications_enabled: Optional[bool] = None

# --- Market Analysis Schemas ---
class MarketAnalysisRequest(BaseModel):
    category: str
    location_name: str
    latitude: float
    longitude: float
    radius: float # in km
    business_name: Optional[str] = None
    target_customer: Optional[str] = None
    budget: Optional[float] = None
    business_size: Optional[float] = None
    operating_hours: Optional[str] = None
    language: Optional[str] = "English"
    limit: Optional[int] = 15

class CompetitorDetail(BaseModel):
    name: str
    category: str
    latitude: float
    longitude: float
    rating: float
    user_ratings_total: int
    price_level: int
    address: str
    distance: float # distance in km
    phone: Optional[str] = None
    website: Optional[str] = None
    google_maps_url: Optional[str] = None
    opening_hours: Optional[str] = None
    opening_time: Optional[str] = None
    closing_time: Optional[str] = None
    status: Optional[str] = None
    brand: Optional[str] = None
    operator: Optional[str] = None
    tags: Optional[Dict[str, Any]] = None

class DemographicsDetail(BaseModel):
    population: int
    household_count: int
    median_income: float
    employment_rate: float
    median_age: float
    urban_ratio: float

class DemandSupplyDetail(BaseModel):
    demand_index: float # 0 - 100
    supply_index: float # 0 - 100
    opportunity_gap: float # -100 to 100
    market_saturation: float # 0 - 100

class MarketScores(BaseModel):
    opportunity_score: float # 0 - 100
    competition_score: float # 0 - 100
    demand_score: float # 0 - 100
    growth_potential: float # 0 - 100
    population_score: float # 0 - 100
    risk_level: str # 'Low', 'Medium', 'High'

class MarketAnalysisResponse(BaseModel):
    category: str
    location_name: str
    latitude: float
    longitude: float
    radius: float
    scores: MarketScores
    competitors: List[CompetitorDetail]
    demographics: DemographicsDetail
    demand_supply: DemandSupplyDetail
    ai_summary: Optional[str] = None
    ai_analysis: Optional[Dict[str, Any]] = None
    poi_summary: Optional[Dict[str, int]] = None   # POI category breakdown e.g. {"Restaurant": 14, "Pharmacy": 3}
    categorized_pois: Optional[Dict[str, Any]] = None
    created_at: datetime

class SaveReportRequest(BaseModel):
    category: str
    location_name: str
    latitude: float
    longitude: float
    radius: float
    metrics: Dict[str, Any]
    ai_summary: str

class SavedReportResponse(BaseModel):
    id: str
    category: str
    location_name: str
    latitude: float
    longitude: float
    radius: float
    metrics: Dict[str, Any]
    ai_summary: Optional[str] = None
    created_at: datetime

# --- AI Chat Schemas ---
class AIChatRequest(BaseModel):
    message: str
    session_id: str
    context: Optional[Dict[str, Any]] = None  # Latest market metrics for grounded answers
    firebase_context: Optional[List[Dict[str, Any]]] = None  # All past analysis objects from Firebase RT DB

class AIChatResponse(BaseModel):
    message: str
    session_id: str
    created_at: datetime

class AIReportRequest(BaseModel):
    metrics: Dict[str, Any]

class MarketCompareRequest(BaseModel):
    category: str
    radius: float
    location_a_name: str
    location_a_latitude: float
    location_a_longitude: float
    location_b_name: str
    location_b_latitude: float
    location_b_longitude: float

# --- Advanced Location Finder Schemas ---
class CompetitorDistanceItem(BaseModel):
    competitor_name: str
    straight_distance: float # km
    road_distance: float # km
    travel_time: float # minutes
    risk_level: str # 'Very Low', 'Low', 'Medium', 'High'
    route_geometry: Optional[List[List[float]]] = None # [[lat, lon], ...]

class LocationScoreBreakdown(BaseModel):
    market_opportunity: float # 0 - 100
    competition_advantage: float # 0 - 100
    accessibility: float # 0 - 100
    demand_potential: float # 0 - 100
    rent_affordability: float # 0 - 100
    property_suitability: float # 0 - 100
    infrastructure: float # 0 - 100
    final_location_score: float # 0 - 100
    confidence: float # percentage 0 - 100
    risk_level: str # 'Low', 'Medium', 'High'
    recommendation_tier: str # 'Best Location', 'Highly Recommended', 'Recommended', 'Consider', 'Rejected'

class RentalPropertyDetail(BaseModel):
    id: int
    name: str
    address: str
    latitude: float
    longitude: float
    property_type: Optional[str] = "Commercial Shop"
    area_sqft: Optional[float] = None
    monthly_rent: Optional[float] = None # None means Rent not disclosed
    deposit: Optional[float] = None
    rating: Optional[float] = None
    reviews_count: Optional[int] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    listing_url: Optional[str] = None
    availability: str = "Available"
    source: str = "Google Maps Commercial Listings"
    distance_from_center: float # km
    straight_nearest_competitor: float # km
    road_nearest_competitor: float # km
    average_road_competitor_distance: float # km
    competitor_distances: List[CompetitorDistanceItem] = []
    score_breakdown: LocationScoreBreakdown
    ai_rationale: Optional[str] = None
    photos: List[str] = []

class AdvancedLocationRequest(BaseModel):
    search_id: Optional[int] = None
    business_category: str
    latitude: float
    longitude: float
    radius_km: float = 2.0
    location_name: Optional[str] = "Salem, Tamil Nadu"
    max_rent: Optional[float] = None
    min_area: Optional[float] = None

class AdvancedLocationResponse(BaseModel):
    analysis_id: int
    business_category: str
    market_latitude: float
    market_longitude: float
    radius_km: float
    properties_found: int
    qualified_properties: int
    best_location: Optional[RentalPropertyDetail] = None
    top_recommendations: List[RentalPropertyDetail] = []
    all_properties: List[RentalPropertyDetail] = []
    ai_verdict: Dict[str, Any] = {}
    created_at: datetime

class RentalComparisonRequest(BaseModel):
    analysis_id: int
    property_ids: List[int]

class RentalComparisonResponse(BaseModel):
    properties: List[RentalPropertyDetail]
    matrix: Dict[str, Any]
    ai_synthesis: str

