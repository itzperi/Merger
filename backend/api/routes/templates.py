from fastapi import APIRouter, Depends, HTTPException, status, Query
from supabase import Client
from typing import List, Optional

from ..dependencies import get_optional_current_user, CurrentUser
from ..database import get_db
from ..models import TemplateResponse, SuccessResponse

router = APIRouter()

@router.get("/", response_model=List[TemplateResponse])
async def get_templates(
    category: Optional[str] = Query(None, description="Filter by category"),
    trending: Optional[bool] = Query(None, description="Filter by trending status"),
    limit: int = Query(50, ge=1, le=100, description="Number of templates to return"),
    offset: int = Query(0, ge=0, description="Number of templates to skip"),
    current_user: Optional[CurrentUser] = Depends(get_optional_current_user),
    db: Client = Depends(get_db)
):
    """Get list of templates with optional filtering"""
    try:
        query = db.table("templates").select("*")
        
        if category:
            query = query.eq("category", category)
        
        if trending is not None:
            query = query.eq("trending", trending)
        
        query = query.order("trending", desc=True).order("views", desc=True)
        query = query.range(offset, offset + limit - 1)
        
        response = query.execute()
        
        return [TemplateResponse(**template) for template in response.data]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve templates: {str(e)}"
        )

@router.get("/{template_id}", response_model=TemplateResponse)
async def get_template(
    template_id: str,
    current_user: Optional[CurrentUser] = Depends(get_optional_current_user),
    db: Client = Depends(get_db)
):
    """Get a specific template by ID"""
    try:
        response = db.table("templates").select("*").eq("id", template_id).single().execute()
        
        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found"
            )
        
        return TemplateResponse(**response.data)
        
    except Exception as e:
        if "PGRST116" in str(e):  # No rows returned
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found"
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve template: {str(e)}"
        )

@router.post("/{template_id}/use", response_model=dict)
async def use_template(
    template_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Initiate video generation with a template"""
    try:
        # Verify template exists
        template_response = db.table("templates").select("id, title").eq("id", template_id).single().execute()
        
        if not template_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found"
            )
        
        # Check if user has a photo
        photo_response = db.table("encrypted_photos").select("id").eq("user_id", current_user.id).execute()
        
        if not photo_response.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User must upload a photo before using templates"
            )
        
        # This endpoint would typically create a job and return job details
        # For now, we'll return a placeholder response
        return {
            "message": "Template usage initiated",
            "template_id": template_id,
            "user_id": current_user.id,
            "requires_scenario": True
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to use template: {str(e)}"
        )

@router.get("/categories/list", response_model=List[str])
async def get_categories(
    db: Client = Depends(get_db)
):
    """Get list of all template categories"""
    try:
        response = db.table("templates").select("category").execute()
        
        # Extract unique categories
        categories = list(set(template["category"] for template in response.data))
        categories.sort()
        
        return categories
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve categories: {str(e)}"
        )
