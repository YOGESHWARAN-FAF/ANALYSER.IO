from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.connection import get_db
from backend.app.authentication.jwt import get_current_user
from backend.app.models.database_models import UserModel, SearchHistoryModel, SavedReportModel, UserSettingModel
from backend.app.models.schemas import ProfileResponse, ProfileUpdateRequest, UserSettingsResponse, UserSettingsUpdateRequest

router = APIRouter(prefix="", tags=["User Settings & Profile"])

@router.get("/profile", response_model=ProfileResponse)
def get_profile(db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    search_count = db.query(SearchHistoryModel).filter(SearchHistoryModel.user_id == current_user.id).count()
    saved_reports_count = db.query(SavedReportModel).filter(SavedReportModel.user_id == current_user.id).count()
    
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "avatar_url": current_user.avatar_url,
        "search_count": search_count,
        "saved_reports_count": saved_reports_count,
        "created_at": current_user.created_at
    }

@router.put("/profile", response_model=ProfileResponse)
def update_profile(req: ProfileUpdateRequest, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    if req.name is not None:
        current_user.name = req.name
    if req.avatar_url is not None:
        current_user.avatar_url = req.avatar_url
    
    db.commit()
    db.refresh(current_user)
    
    search_count = db.query(SearchHistoryModel).filter(SearchHistoryModel.user_id == current_user.id).count()
    saved_reports_count = db.query(SavedReportModel).filter(SavedReportModel.user_id == current_user.id).count()
    
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "avatar_url": current_user.avatar_url,
        "search_count": search_count,
        "saved_reports_count": saved_reports_count,
        "created_at": current_user.created_at
    }

@router.get("/settings", response_model=UserSettingsResponse)
def get_settings(db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    settings = db.query(UserSettingModel).filter(UserSettingModel.user_id == current_user.id).first()
    if not settings:
        # Create default
        settings = UserSettingModel(
            user_id=current_user.id,
            theme="dark",
            language="en",
            distance_unit="km",
            notifications_enabled=True
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
        
    return {
        "theme": settings.theme,
        "language": settings.language,
        "distance_unit": settings.distance_unit,
        "notifications_enabled": settings.notifications_enabled
    }

@router.put("/settings", response_model=UserSettingsResponse)
def update_settings(req: UserSettingsUpdateRequest, db: Session = Depends(get_db), current_user: UserModel = Depends(get_current_user)):
    settings = db.query(UserSettingModel).filter(UserSettingModel.user_id == current_user.id).first()
    if not settings:
        settings = UserSettingModel(user_id=current_user.id)
        db.add(settings)
        
    if req.theme is not None:
        settings.theme = req.theme
    if req.language is not None:
        settings.language = req.language
    if req.distance_unit is not None:
        settings.distance_unit = req.distance_unit
    if req.notifications_enabled is not None:
        settings.notifications_enabled = req.notifications_enabled
        
    db.commit()
    db.refresh(settings)
    
    return {
        "theme": settings.theme,
        "language": settings.language,
        "distance_unit": settings.distance_unit,
        "notifications_enabled": settings.notifications_enabled
    }
