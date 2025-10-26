from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client
from typing import List

from ..dependencies import get_current_user, CurrentUser
from ..database import get_db
from ..models import (
    PhotoUploadRequest, 
    EncryptedPhotoResponse, 
    SuccessResponse, 
    ErrorResponse
)

router = APIRouter()

@router.get("/", response_model=EncryptedPhotoResponse)
async def get_user_photo(
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Get user's encrypted photo"""
    try:
        response = db.table("encrypted_photos").select("*").eq("user_id", current_user.id).single().execute()
        
        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No photo found for user"
            )
        
        return EncryptedPhotoResponse(**response.data)
        
    except Exception as e:
        if "PGRST116" in str(e):  # No rows returned
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No photo found for user"
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve photo"
        )

@router.post("/", response_model=EncryptedPhotoResponse)
async def upload_photo(
    request: PhotoUploadRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Upload or update user's encrypted photo"""
    try:
        # Check if user already has a photo
        existing_response = db.table("encrypted_photos").select("id").eq("user_id", current_user.id).execute()
        
        photo_data = {
            "user_id": current_user.id,
            "encrypted_data": request.encrypted_data,
            "encryption_key_hash": request.encryption_key_hash,
            "file_name": request.file_name,
            "file_size": request.file_size,
            "mime_type": request.mime_type,
        }
        
        if existing_response.data:
            # Update existing photo
            response = db.table("encrypted_photos").update(photo_data).eq("user_id", current_user.id).select().single().execute()
        else:
            # Insert new photo
            response = db.table("encrypted_photos").insert(photo_data).select().single().execute()
        
        return EncryptedPhotoResponse(**response.data)
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload photo: {str(e)}"
        )

@router.delete("/", response_model=SuccessResponse)
async def delete_photo(
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Delete user's encrypted photo"""
    try:
        response = db.table("encrypted_photos").delete().eq("user_id", current_user.id).execute()
        
        return SuccessResponse(
            message="Photo deleted successfully"
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete photo: {str(e)}"
        )

@router.get("/exists", response_model=dict)
async def check_photo_exists(
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Check if user has an encrypted photo"""
    try:
        response = db.table("encrypted_photos").select("id").eq("user_id", current_user.id).execute()
        
        return {
            "exists": len(response.data) > 0,
            "user_id": current_user.id
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to check photo existence: {str(e)}"
        )
