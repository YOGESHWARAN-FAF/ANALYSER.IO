import os
import sys
from pathlib import Path

# Add project root directory to sys.path so 'backend' package imports work seamlessly
root_dir = Path(__file__).resolve().parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Helper to load .env file manually if not loaded (e.g., if main.py is run directly)
def load_env():
    from pathlib import Path
    current = Path(__file__).resolve().parent
    for p in [current, current.parent, current.parent.parent]:
        dotenv_path = p / ".env"
        if dotenv_path.exists():
            with open(dotenv_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if "=" in line:
                        key, val = line.split("=", 1)
                        key = key.strip()
                        val = val.strip()
                        if val.startswith('"') and val.endswith('"'):
                            val = val[1:-1]
                        elif val.startswith("'") and val.endswith("'"):
                            val = val[1:-1]
                        val = val.replace('\\n', '\n')
                        if key not in os.environ:
                            os.environ[key] = val
            break

load_env()

# Initialize Firebase Admin SDK if configured
firebase_project_id = os.getenv("FIREBASE_PROJECT_ID")
firebase_private_key = os.getenv("FIREBASE_PRIVATE_KEY")
firebase_client_email = os.getenv("FIREBASE_CLIENT_EMAIL")

try:
    import firebase_admin
    from firebase_admin import credentials
    if not firebase_admin._apps:
        backend_dir = os.path.dirname(os.path.abspath(__file__))
        local_json_path = os.path.join(backend_dir, "..", "mgf-saas-firebase-adminsdk-fbsvc-a48f168768.json")
        if os.path.exists(local_json_path):
            cred = credentials.Certificate(local_json_path)
            firebase_admin.initialize_app(cred)
            print(f"Firebase Admin SDK initialized successfully from file: {local_json_path}")
        elif firebase_project_id and firebase_private_key and firebase_client_email:
            cred = credentials.Certificate({
                "type": "service_account",
                "project_id": firebase_project_id,
                "private_key": firebase_private_key,
                "client_email": firebase_client_email,
                "token_uri": "https://oauth2.googleapis.com/token",
            })
            firebase_admin.initialize_app(cred)
            print("Firebase Admin SDK initialized successfully from environment.")
except Exception as e:
    print(f"Error initializing Firebase Admin SDK: {e}")

from backend.app.database.connection import init_db
from backend.app.routers import auth, market, ai, user, advanced_location

# Create database tables
try:
    init_db()
except Exception as e:
    print(f"Error initializing database tables: {e}")

app = FastAPI(
    title="Market Gap Finder API",
    description="Backend Geospatial Analytics and AI Advisor Services for physical business planning",
    version="1.0.0"
)

# CORS configuration
# React default Vite ports are 5173/3000
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handling middleware
@app.middleware("http")
async def error_handling_middleware(request: Request, call_next):
    try:
        response = await call_next(request)
        return response
    except Exception as exc:
        print(f"Unhandled server exception: {exc}")
        return JSONResponse(
            status_code=500,
            content={"detail": f"Internal Server Error: {str(exc)}"}
        )

# Register routers
app.include_router(auth.router)
app.include_router(market.router)
app.include_router(ai.router)
app.include_router(user.router)
app.include_router(advanced_location.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Market Gap Finder API Engine",
        "documentation": "/docs"
    }

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run("main:app", host=host, port=port, reload=True)
