import os
import datetime
from typing import Optional, Dict, Any
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from backend.app.database.connection import get_db
from backend.app.models.database_models import UserModel

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "market-gap-finder-super-secret-key-9999")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 # 1 hour
REFRESH_TOKEN_EXPIRE_DAYS = 7

security_scheme = HTTPBearer(auto_error=False)

def create_access_token(data: dict, expires_delta: Optional[datetime.timedelta] = None) -> str:
    to_encode = data.copy()
    to_encode.update({"type": "access"})
    if expires_delta:
        expire = datetime.datetime.utcnow() + expires_delta
    else:
        expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def create_refresh_token(data: dict, expires_delta: Optional[datetime.timedelta] = None) -> str:
    to_encode = data.copy()
    to_encode.update({"type": "refresh"})
    if expires_delta:
        expire = datetime.datetime.utcnow() + expires_delta
    else:
        expire = datetime.datetime.utcnow() + datetime.timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_refresh_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "refresh":
            return None
        return payload
    except JWTError:
        return None

def verify_access_token(token: str) -> Optional[dict]:
    try:
        # First, try to decode as local HS256 JWT
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") == "refresh":
            return None
        return payload
    except JWTError:
        # Try to verify as Firebase ID Token using official Firebase Admin SDK
        firebase_project_id = os.getenv("FIREBASE_PROJECT_ID")
        if firebase_project_id:
            try:
                from firebase_admin import auth as firebase_auth
                decoded_token = firebase_auth.verify_id_token(token)
                if decoded_token:
                    email = decoded_token.get("email", "")
                    name = decoded_token.get("name", email.split("@")[0] if email else "Firebase User")
                    return {
                        "sub": decoded_token.get("uid"),
                        "email": email,
                        "name": name
                    }
            except Exception as e:
                print(f"Firebase fallback verification failed: {e}")
        return None

def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme), db: Session = Depends(get_db)) -> UserModel:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    payload = verify_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials or session expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("sub")
    if not user_id:
         raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )
         
    # Query user from DB
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        # Auto-create user profile in DB to make mock logins smooth
        email = payload.get("email", f"{user_id}@example.com")
        name = payload.get("name", user_id.capitalize())
        user = UserModel(id=user_id, email=email, name=name, avatar_url=f"https://api.dicebear.com/7.x/adventurer/svg?seed={user_id}")
        db.add(user)
        db.commit()
        db.refresh(user)
        
    return user

def get_current_user_optional(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme), db: Session = Depends(get_db)) -> UserModel:
    try:
        if credentials:
            return get_current_user(credentials, db)
    except Exception:
        pass

    # Return or auto-create default guest user
    guest_id = "guest_user"
    user = db.query(UserModel).filter(UserModel.id == guest_id).first()
    if not user:
        user = UserModel(id=guest_id, email="guest@marketgapfinder.com", name="Guest User", avatar_url="https://api.dicebear.com/7.x/adventurer/svg?seed=guest")
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

