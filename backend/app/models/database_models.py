import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from backend.app.database.connection import Base

class UserModel(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, index=True) # Firebase UID or local ID
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=True)
    hashed_password = Column(String, nullable=True) # Used for local mock auth
    avatar_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class SearchHistoryModel(Base):
    __tablename__ = "search_history"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category = Column(String, nullable=False)
    location_name = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    radius = Column(Float, nullable=False)
    opportunity_score = Column(Float, nullable=True)
    businesses_found_count = Column(Integer, nullable=True)
    analysis_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class BusinessModel(Base):
    __tablename__ = "businesses"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    rating = Column(Float, nullable=True)
    reviews_count = Column(Integer, nullable=True)
    category = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    website = Column(String, nullable=True)
    address = Column(String, nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    google_maps_url = Column(String, unique=True, index=True, nullable=True)
    opening_hours = Column(Text, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class SearchBusinessModel(Base):
    __tablename__ = "search_businesses"
    search_id = Column(Integer, ForeignKey("search_history.id", ondelete="CASCADE"), primary_key=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), primary_key=True)

class SavedReportModel(Base):
    __tablename__ = "saved_reports"
    id = Column(String, primary_key=True, index=True) # UUID
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category = Column(String, nullable=False)
    location_name = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    radius = Column(Float, nullable=False)
    metrics_json = Column(Text, nullable=False) # Stores JSON representation of analysis
    ai_summary = Column(Text, nullable=True)     # Stores AI feedback markdown
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class UserSettingModel(Base):
    __tablename__ = "user_settings"
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    theme = Column(String, default="dark")
    language = Column(String, default="en")
    distance_unit = Column(String, default="km")
    notifications_enabled = Column(Boolean, default=True)

class AIChatMessageModel(Base):
    __tablename__ = "ai_chat_messages"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    session_id = Column(String, nullable=False, index=True)
    sender = Column(String, nullable=False) # 'user' or 'ai'
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class CompetitorLocationModel(Base):
    __tablename__ = "competitor_locations"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False, index=True)
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)
    rating = Column(Float, default=4.0)
    user_ratings_total = Column(Integer, default=10)
    price_level = Column(Integer, default=2)
    address = Column(String, nullable=True)

class DemographicDataModel(Base):
    __tablename__ = "demographic_data"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    city_name = Column(String, unique=True, index=True, nullable=False)
    state = Column(String, nullable=False)
    population = Column(Integer, nullable=False)
    household_count = Column(Integer, nullable=False)
    median_income = Column(Float, nullable=False)
    employment_rate = Column(Float, nullable=False)
    median_age = Column(Float, nullable=False)
    urban_ratio = Column(Float, nullable=False) # e.g. 0.85

class ComparisonHistoryModel(Base):
    __tablename__ = "comparison_history"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category = Column(String, nullable=False)
    radius = Column(Float, nullable=False)
    location_a_name = Column(String, nullable=False)
    location_a_latitude = Column(Float, nullable=False)
    location_a_longitude = Column(Float, nullable=False)
    location_b_name = Column(String, nullable=False)
    location_b_latitude = Column(Float, nullable=False)
    location_b_longitude = Column(Float, nullable=False)
    comparison_json = Column(Text, nullable=True) # stores the complete result dict
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ComparisonBusinessModel(Base):
    __tablename__ = "comparison_businesses"
    comparison_id = Column(Integer, ForeignKey("comparison_history.id", ondelete="CASCADE"), primary_key=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), primary_key=True)

class RentalPropertyModel(Base):
    __tablename__ = "rental_properties"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    address = Column(String, nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    property_type = Column(String, nullable=True)
    area_sqft = Column(Float, nullable=True)
    monthly_rent = Column(Float, nullable=True) # None means Rent not disclosed
    deposit = Column(Float, nullable=True)
    rating = Column(Float, nullable=True)
    reviews_count = Column(Integer, nullable=True)
    phone = Column(String, nullable=True)
    website = Column(String, nullable=True)
    listing_url = Column(String, nullable=True)
    availability = Column(String, default="Available")
    source = Column(String, default="Google Maps Commercial Listings")
    raw_data = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class AdvancedLocationAnalysisModel(Base):
    __tablename__ = "advanced_location_analyses"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    search_id = Column(Integer, ForeignKey("search_history.id", ondelete="CASCADE"), nullable=True)
    business_category = Column(String, nullable=False)
    market_latitude = Column(Float, nullable=False)
    market_longitude = Column(Float, nullable=False)
    radius_km = Column(Float, nullable=False)
    properties_found = Column(Integer, default=0)
    qualified_properties = Column(Integer, default=0)
    best_location_id = Column(Integer, nullable=True)
    analysis_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class PropertyCompetitorDistanceModel(Base):
    __tablename__ = "property_competitor_distances"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    analysis_id = Column(Integer, ForeignKey("advanced_location_analyses.id", ondelete="CASCADE"), nullable=False)
    property_id = Column(Integer, ForeignKey("rental_properties.id", ondelete="CASCADE"), nullable=False)
    competitor_name = Column(String, nullable=False)
    straight_distance = Column(Float, nullable=False) # km
    road_distance = Column(Float, nullable=False) # km
    travel_time = Column(Float, nullable=False) # minutes
    route_geometry = Column(Text, nullable=True) # GeoJSON polyline
    risk_level = Column(String, default="Low")

