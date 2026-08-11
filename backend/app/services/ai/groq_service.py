import os
import time
import logging
from groq import Groq

logger = logging.getLogger("groq_service")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

client = None
if GROQ_API_KEY and GROQ_API_KEY != "your_groq_api_key":
    try:
        client = Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        logger.error(f"Failed to initialize Groq client: {str(e)}")

def get_groq_client():
    global client
    if not client:
        api_key = os.getenv("GROQ_API_KEY", "")
        if api_key and api_key != "your_groq_api_key":
            try:
                client = Groq(api_key=api_key)
            except Exception as e:
                logger.error(f"Failed to dynamically initialize Groq client: {str(e)}")
    return client

def call_groq_api(messages: list, temperature: float = 0.2, max_completion_tokens: int = 1524) -> str:
    """
    Call Groq Chat Completions API.
    Handles logging of request time, model, response time, tokens used, and errors.
    """
    g_client = get_groq_client()
    if not g_client:
        raise ValueError("GROQ_API_KEY is not configured in the environment.")

    model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
    start_time = time.time()
    request_time_str = time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime(start_time))

    logger.info(f"Groq API Request - Time: {request_time_str}, Model: {model}")

    try:
        response = g_client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            max_completion_tokens=max_completion_tokens
        )
        
        response_time = time.time() - start_time
        content = response.choices[0].message.content
        
        tokens_used = 0
        if hasattr(response, "usage") and response.usage:
            tokens_used = response.usage.total_tokens
            
        logger.info(
            f"Groq API Response - Time Taken: {response_time:.2f}s, "
            f"Tokens Used: {tokens_used}, Model: {model}"
        )
        return content
    except Exception as e:
        response_time = time.time() - start_time
        logger.error(f"Groq API Error - Time Taken: {response_time:.2f}s, Error: {str(e)}")
        raise e
