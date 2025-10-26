from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import Client
from jose import JWTError, jwt
import os
from typing import Optional

from .database import get_db

security = HTTPBearer()

class CurrentUser:
    def __init__(self, user_id: str, email: str):
        self.id = user_id
        self.email = email

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Client = Depends(get_db)
) -> CurrentUser:
    """Get current authenticated user from JWT token"""
    
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Verify JWT token with Supabase
        token = credentials.credentials
        
        # Get user from Supabase auth
        response = db.auth.get_user(token)
        
        if not response.user:
            raise credentials_exception
            
        user = response.user
        
        return CurrentUser(
            user_id=user.id,
            email=user.email or ""
        )
        
    except Exception as e:
        print(f"Auth error: {e}")
        raise credentials_exception

async def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Client = Depends(get_db)
) -> Optional[CurrentUser]:
    """Get current user if authenticated, otherwise return None"""
    
    if not credentials:
        return None
        
    try:
        return await get_current_user(credentials, db)
    except HTTPException:
        return None
