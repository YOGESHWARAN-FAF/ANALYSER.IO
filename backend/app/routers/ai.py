import datetime
import logging
from typing import Dict, Any
from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from backend.app.database.connection import get_db
from backend.app.authentication.jwt import get_current_user
from backend.app.models.database_models import UserModel, AIChatMessageModel
from backend.app.models.schemas import AIChatRequest, AIChatResponse, AIReportRequest
from backend.app.ai.advisor import (
    generate_ai_chat_response,
    generate_ai_report_service,
    generate_ai_comparison_service
)

logger = logging.getLogger("ai_router")

router = APIRouter(prefix="/ai", tags=["AI Advisor"])

class AICompareRequest(BaseModel):
    category: str
    metrics_a: Dict[str, Any]
    metrics_b: Dict[str, Any]

@router.post("/chat", response_model=AIChatResponse)
async def chat_with_advisor(
    req: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(get_current_user)
):
    # 1. Fetch chat history for this session_id & user_id
    history_records = db.query(AIChatMessageModel)\
        .filter(AIChatMessageModel.session_id == req.session_id, AIChatMessageModel.user_id == current_user.id)\
        .order_by(AIChatMessageModel.created_at.asc())\
        .all()
        
    history = [
        {"sender": r.sender, "message": r.message} 
        for r in history_records
    ]

    # 2. Call chat responder
    try:
        ai_response = await generate_ai_chat_response(
            message=req.message,
            history=history,
            context=req.context,
            firebase_analyses=req.firebase_context
        )
    except Exception as e:
        logger.error(f"Groq Chat service failed: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "AI service temporarily unavailable."
            }
        )

    # 3. Store messages in DB
    user_msg = AIChatMessageModel(
        user_id=current_user.id,
        session_id=req.session_id,
        sender="user",
        message=req.message
    )
    ai_msg = AIChatMessageModel(
        user_id=current_user.id,
        session_id=req.session_id,
        sender="assistant",
        message=ai_response
    )
    db.add(user_msg)
    db.add(ai_msg)
    db.commit()

    return {
        "message": ai_response,
        "session_id": req.session_id,
        "created_at": datetime.datetime.utcnow()
    }

@router.post("/report")
async def generate_ai_report(
    req: AIReportRequest,
    current_user: UserModel = Depends(get_current_user)
):
    try:
        report_text = await generate_ai_report_service(req.metrics)
        return {"report": report_text}
    except Exception as e:
        logger.error(f"Groq Report service failed: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "AI service temporarily unavailable."
            }
        )

@router.post("/compare")
async def compare_locations_ai(
    req: AICompareRequest,
    current_user: UserModel = Depends(get_current_user)
):
    try:
        comparison_res = await generate_ai_comparison_service(
            category=req.category,
            metrics_a=req.metrics_a,
            metrics_b=req.metrics_b
        )
        return comparison_res
    except Exception as e:
        logger.error(f"Groq Comparison service failed: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "message": "AI service temporarily unavailable."
            }
        )
