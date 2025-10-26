from fastapi import APIRouter, Depends, HTTPException, status, Request
from supabase import Client
from typing import Dict, Any
import json

from ..dependencies import get_db
from ..models import KieAICallbackData
from ...workers.sora_client import SoraClient
from ...workers.notifications import send_notification

router = APIRouter()

@router.post("/kie-ai/callback")
async def kie_ai_callback(
    request: Request,
    db: Client = Depends(get_db)
):
    """Handle Kie AI Sora 2 webhook callbacks"""
    
    try:
        # Parse the callback data
        callback_data = await request.json()
        
        # Validate callback data structure
        if not callback_data.get("data") or not callback_data["data"].get("taskId"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid callback data structure"
            )
        
        task_id = callback_data["data"]["taskId"]
        
        # Find the job in our database
        job_response = db.table("video_generation_jobs").select("*").eq("sora_job_id", task_id).single().execute()
        
        if not job_response.data:
            print(f"No job found for Kie AI task ID: {task_id}")
            return {"status": "ignored", "reason": "Job not found"}
        
        job = job_response.data
        
        # Parse callback data using SoraClient
        sora_client = SoraClient()
        parsed_data = sora_client.parse_callback_data(callback_data)
        
        if not parsed_data.get("success"):
            # Update job as failed
            db.table("video_generation_jobs").update({
                "status": "failed",
                "error_message": parsed_data.get("error", "Unknown error from Kie AI"),
                "updated_at": "now()"
            }).eq("id", job["id"]).execute()
            
            # Send failure notification
            send_notification.delay(
                user_id=job["user_id"],
                title="Video Generation Failed",
                body=f"Sorry, there was an error generating your video: {parsed_data.get('error', 'Unknown error')}",
                data={"job_id": job["id"], "error": parsed_data.get("error")}
            )
            
            return {"status": "processed", "action": "job_failed"}
        
        # Handle successful completion
        status = parsed_data.get("status")
        
        if status == "success":
            video_urls = parsed_data.get("video_urls", [])
            
            if video_urls:
                # Update job as completed
                from datetime import datetime
                db.table("video_generation_jobs").update({
                    "status": "completed",
                    "progress": 100,
                    "output_video_url": video_urls[0],
                    "completed_at": datetime.utcnow().isoformat(),
                    "updated_at": "now()"
                }).eq("id", job["id"]).execute()
                
                # Send success notification
                send_notification.delay(
                    user_id=job["user_id"],
                    title="Video Generation Complete",
                    body="Your video is ready! Click to view and download.",
                    data={"job_id": job["id"], "video_url": video_urls[0]}
                )
                
                return {"status": "processed", "action": "job_completed", "video_url": video_urls[0]}
            else:
                # No video URLs returned
                db.table("video_generation_jobs").update({
                    "status": "failed",
                    "error_message": "No video URLs returned from Kie AI",
                    "updated_at": "now()"
                }).eq("id", job["id"]).execute()
                
                return {"status": "processed", "action": "job_failed", "reason": "no_video_urls"}
        
        elif status == "fail":
            error_msg = parsed_data.get("error", "Unknown error")
            
            # Update job as failed
            db.table("video_generation_jobs").update({
                "status": "failed",
                "error_message": error_msg,
                "updated_at": "now()"
            }).eq("id", job["id"]).execute()
            
            # Send failure notification
            send_notification.delay(
                user_id=job["user_id"],
                title="Video Generation Failed",
                body=f"Sorry, there was an error generating your video: {error_msg}",
                data={"job_id": job["id"], "error": error_msg}
            )
            
            return {"status": "processed", "action": "job_failed", "error": error_msg}
        
        else:
            # Job is still in progress (waiting, processing, etc.)
            # Update progress based on status
            progress = 50 if status == "waiting" else 75
            
            db.table("video_generation_jobs").update({
                "status": "processing",
                "progress": progress,
                "updated_at": "now()"
            }).eq("id", job["id"]).execute()
            
            return {"status": "processed", "action": "job_updated", "progress": progress}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error processing Kie AI callback: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process callback: {str(e)}"
        )

@router.get("/kie-ai/callback/health")
async def callback_health_check():
    """Health check endpoint for Kie AI webhook"""
    return {"status": "healthy", "service": "kie-ai-callback"}
