from typing import List, Dict, Any
from backend.app.services.ai.groq_service import call_groq_api
from backend.app.services.ai.prompt_builder import build_chat_prompt

def ai_chat(
    message: str,
    history: List[Dict[str, str]],
    context: Dict[str, Any] = None,
    firebase_analyses: List[Dict[str, Any]] = None
) -> str:
    """
    Execute Advisor AI Chat query using Groq API.
    """
    messages = build_chat_prompt(message, history, context, firebase_analyses)
    return call_groq_api(messages, temperature=0.3)
