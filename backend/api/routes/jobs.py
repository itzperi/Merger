from fastapi import APIRouter, Depends, HTTPException, status, Query
from supabase import Client
from typing import List, Optional
from datetime import datetime

from ..dependencies import get_current_user, CurrentUser
from ..database import get_db
from ..models import (
    CreateJobRequest, 
    JobResponse, 
    JobUpdateRequest, 
    JobStatus,
    SuccessResponse
)

router = APIRouter()

@router.post("/", response_model=JobResponse)
async def create_job(
    request: CreateJobRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Create a new video generation job"""
    try:
        # Verify template exists
        template_response = db.table("templates").select("id, title").eq("id", request.template_id).single().execute()
        
        if not template_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Template not found"
            )
        
        # If encrypted_photo_id is provided, verify it exists and belongs to user
        if request.encrypted_photo_id:
            photo_response = db.table("encrypted_photos").select("id").eq("id", request.encrypted_photo_id).eq("user_id", current_user.id).execute()
            
            if not photo_response.data:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Encrypted photo not found or doesn't belong to user"
                )
        
        # Create job
        job_data = {
            "user_id": current_user.id,
            "template_id": request.template_id,
            "scenario_text": request.scenario_text,
            "encrypted_photo_id": request.encrypted_photo_id,
            "aspect_ratio": request.aspect_ratio,
            "duration": request.duration,
            "remove_watermark": request.remove_watermark,
            "status": JobStatus.QUEUED,
            "progress": 0
        }
        
        response = db.table("video_generation_jobs").insert(job_data).select().single().execute()
        
        # TODO: Queue the job for processing
        # await queue_video_generation_job(response.data["id"])
        
        return JobResponse(**response.data)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create job: {str(e)}"
        )

@router.get("/", response_model=List[JobResponse])
async def get_user_jobs(
    status_filter: Optional[JobStatus] = Query(None, description="Filter by job status"),
    limit: int = Query(50, ge=1, le=100, description="Number of jobs to return"),
    offset: int = Query(0, ge=0, description="Number of jobs to skip"),
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Get user's video generation jobs"""
    try:
        query = db.table("video_generation_jobs").select(`
            *,
            templates (
                id,
                title,
                thumbnail_url
            ),
            encrypted_photos (
                id,
                file_name
            )
        `).eq("user_id", current_user.id)
        
        if status_filter:
            query = query.eq("status", status_filter)
        
        query = query.order("created_at", desc=True)
        query = query.range(offset, offset + limit - 1)
        
        response = query.execute()
        
        return [JobResponse(**job) for job in response.data]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve jobs: {str(e)}"
        )

@router.get("/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Get a specific job by ID"""
    try:
        response = db.table("video_generation_jobs").select(`
            *,
            templates (
                id,
                title,
                thumbnail_url
            ),
            encrypted_photos (
                id,
                file_name
            )
        `).eq("id", job_id).eq("user_id", current_user.id).single().execute()
        
        if not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job not found"
            )
        
        return JobResponse(**response.data)
        
    except Exception as e:
        if "PGRST116" in str(e):  # No rows returned
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job not found"
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve job: {str(e)}"
        )

@router.patch("/{job_id}", response_model=JobResponse)
async def update_job(
    job_id: str,
    request: JobUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Update a job (typically used by background workers)"""
    try:
        # Verify job exists and belongs to user
        existing_response = db.table("video_generation_jobs").select("id").eq("id", job_id).eq("user_id", current_user.id).execute()
        
        if not existing_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job not found"
            )
        
        # Prepare update data
        update_data = request.dict(exclude_unset=True)
        
        # Set completed_at if status is completed
        if request.status == JobStatus.COMPLETED and not request.completed_at:
            update_data["completed_at"] = datetime.utcnow().isoformat()
        
        response = db.table("video_generation_jobs").update(update_data).eq("id", job_id).select().single().execute()
        
        return JobResponse(**response.data)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update job: {str(e)}"
        )

@router.delete("/{job_id}", response_model=SuccessResponse)
async def cancel_job(
    job_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Cancel a job"""
    try:
        # Verify job exists and belongs to user
        existing_response = db.table("video_generation_jobs").select("id, status").eq("id", job_id).eq("user_id", current_user.id).execute()
        
        if not existing_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job not found"
            )
        
        job = existing_response.data[0]
        
        # Only allow cancellation of queued or processing jobs
        if job["status"] in [JobStatus.COMPLETED, JobStatus.FAILED, JobStatus.CANCELLED]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot cancel job with status: {job['status']}"
            )
        
        # Update job status
        response = db.table("video_generation_jobs").update({
            "status": JobStatus.CANCELLED,
            "updated_at": datetime.utcnow().isoformat()
        }).eq("id", job_id).execute()
        
        # TODO: Cancel the job in the background worker system
        
        return SuccessResponse(
            message="Job cancelled successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to cancel job: {str(e)}"
        )

@router.get("/admin/queue", response_model=List[JobResponse])
async def get_jobs_by_status(
    status_filter: JobStatus = Query(..., description="Job status to filter by"),
    limit: int = Query(100, ge=1, le=500, description="Number of jobs to return"),
    db: Client = Depends(get_db)
):
    """Get jobs by status (admin endpoint for background workers)"""
    try:
        response = db.table("video_generation_jobs").select(`
            *,
            profiles (
                id,
                full_name,
                email
            ),
            templates (
                id,
                title
            )
        `).eq("status", status_filter).order("created_at", desc=False).limit(limit).execute()
        
        return [JobResponse(**job) for job in response.data]
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve jobs: {str(e)}"
        )
