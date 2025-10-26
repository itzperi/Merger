from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client
from typing import Optional

from ..dependencies import get_current_user, CurrentUser
from ..database import get_db
from ..models import SuccessResponse

router = APIRouter()

@router.get("/me", response_model=dict)
async def get_current_user_info(
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Get current user information"""
    try:
        # Get user profile from database
        response = db.table("profiles").select("*").eq("id", current_user.id).single().execute()
        
        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User profile not found"
            )
        
        return {
            "id": current_user.id,
            "email": current_user.email,
            "profile": response.data
        }
        
    except Exception as e:
        if "PGRST116" in str(e):  # No rows returned
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User profile not found"
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve user info: {str(e)}"
        )

@router.post("/refresh", response_model=dict)
async def refresh_token(
    current_user: CurrentUser = Depends(get_current_user)
):
    """Refresh user token (placeholder - handled by Supabase client)"""
    return {
        "message": "Token refresh handled by Supabase client",
        "user_id": current_user.id
    }
