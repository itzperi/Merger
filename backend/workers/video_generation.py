import os
import asyncio
import httpx
from typing import Optional
from celery import current_task
from supabase import create_client, Client

from .celery_app import celery_app
from ..api.models import JobStatus
from .sora_client import SoraClient
from .notifications import send_notification

# Initialize Supabase client
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

# Initialize Sora client
sora_client = SoraClient()

@celery_app.task(bind=True, name="workers.video_generation.generate_video")
def generate_video(self, job_id: str):
    """Generate video using Sora API"""
    
    try:
        # Update job status to processing
        update_job_status(job_id, JobStatus.PROCESSING, 10)
        
        # Get job details
        job = get_job_details(job_id)
        if not job:
            raise Exception(f"Job {job_id} not found")
        
        # Get template details
        template = get_template_details(job["template_id"])
        if not template:
            raise Exception(f"Template {job['template_id']} not found")
        
        # Get encrypted photo if provided
        encrypted_photo = None
        if job["encrypted_photo_id"]:
            encrypted_photo = get_encrypted_photo(job["encrypted_photo_id"])
            if not encrypted_photo:
                raise Exception(f"Encrypted photo {job['encrypted_photo_id']} not found")
        
        # Update progress
        update_job_status(job_id, JobStatus.PROCESSING, 30)
        
        # Prepare Sora request
        sora_request = prepare_sora_request(job, template, encrypted_photo)
        
        # Update progress
        update_job_status(job_id, JobStatus.PROCESSING, 50)
        
        # Call Kie AI Sora 2 API
        sora_response = sora_client.generate_video(sora_request)
        
        if not sora_response.get("success"):
            raise Exception(f"Kie AI Sora 2 API error: {sora_response.get('error', 'Unknown error')}")
        
        # Update job with Kie AI task ID
        update_job_sora_id(job_id, sora_response["task_id"])
        
        # Update progress
        update_job_status(job_id, JobStatus.PROCESSING, 70)
        
        # Poll for completion
        video_url = poll_sora_completion(sora_response["task_id"], job_id)
        
        if video_url:
            # Update job as completed
            update_job_completion(job_id, video_url)
            
            # Send success notification
            send_notification.delay(
                user_id=job["user_id"],
                title="Video Generation Complete",
                body=f"Your video '{template['title']}' is ready!",
                data={"job_id": job_id, "video_url": video_url}
            )
            
            return {"success": True, "video_url": video_url}
        else:
            raise Exception("Video generation failed or timed out")
            
    except Exception as e:
        # Update job as failed
        update_job_failure(job_id, str(e))
        
        # Send failure notification
        send_notification.delay(
            user_id=job["user_id"],
            title="Video Generation Failed",
            body=f"Sorry, there was an error generating your video: {str(e)}",
            data={"job_id": job_id, "error": str(e)}
        )
        
        raise self.retry(exc=e, countdown=60, max_retries=3)

def get_job_details(job_id: str) -> Optional[dict]:
    """Get job details from database"""
    try:
        response = supabase.table("video_generation_jobs").select("*").eq("id", job_id).single().execute()
        return response.data
    except Exception as e:
        print(f"Error getting job details: {e}")
        return None

def get_template_details(template_id: str) -> Optional[dict]:
    """Get template details from database"""
    try:
        response = supabase.table("templates").select("*").eq("id", template_id).single().execute()
        return response.data
    except Exception as e:
        print(f"Error getting template details: {e}")
        return None

def get_encrypted_photo(photo_id: str) -> Optional[dict]:
    """Get encrypted photo details from database"""
    try:
        response = supabase.table("encrypted_photos").select("*").eq("id", photo_id).single().execute()
        return response.data
    except Exception as e:
        print(f"Error getting encrypted photo: {e}")
        return None

def prepare_sora_request(job: dict, template: dict, encrypted_photo: Optional[dict]) -> dict:
    """Prepare request for Kie AI Sora 2 API"""
    
    # Build prompt from scenario and template
    prompt = f"Create a video based on this scenario: {job['scenario_text']}"
    if template.get("description"):
        prompt += f" Template context: {template['description']}"
    
    # Ensure prompt doesn't exceed 5000 characters
    if len(prompt) > 5000:
        prompt = prompt[:4997] + "..."
    
    # Get job parameters (these would be stored in the job data)
    # For now, we'll use defaults, but in a real implementation,
    # these would come from the job creation request
    aspect_ratio = job.get("aspect_ratio", "landscape")
    duration = job.get("duration", "10")
    remove_watermark = job.get("remove_watermark", True)
    
    request = {
        "prompt": prompt,
        "aspect_ratio": aspect_ratio,
        "n_frames": duration,
        "remove_watermark": remove_watermark
    }
    
    # Note: Kie AI Sora 2 API doesn't support image input in the current version
    # If encrypted photo is provided, we could potentially use it in the prompt description
    if encrypted_photo:
        # Add photo context to prompt
        request["prompt"] = f"Using the uploaded photo as reference, {request['prompt']}"
    
    return request

def poll_sora_completion(task_id: str, job_id: str, max_attempts: int = 60) -> Optional[str]:
    """Poll Kie AI Sora 2 API for job completion"""
    
    for attempt in range(max_attempts):
        try:
            # Check Kie AI job status
            status_response = sora_client.get_job_status(task_id)
            
            if not status_response.get("success"):
                raise Exception(f"Failed to get job status: {status_response.get('error', 'Unknown error')}")
            
            status = status_response.get("status")
            
            if status == "success":
                video_urls = status_response.get("video_urls", [])
                if video_urls:
                    return video_urls[0]  # Return first video URL
                else:
                    raise Exception("No video URLs returned from Kie AI")
            elif status == "fail":
                error_msg = status_response.get("error", "Unknown error")
                raise Exception(f"Kie AI job failed: {error_msg}")
            
            # Update progress
            progress = 70 + (attempt / max_attempts) * 25
            update_job_status(job_id, JobStatus.PROCESSING, int(progress))
            
            # Wait before next attempt
            import time
            time.sleep(30)  # Wait 30 seconds
            
        except Exception as e:
            print(f"Error polling Kie AI completion: {e}")
            if attempt == max_attempts - 1:
                raise e
    
    return None

def update_job_status(job_id: str, status: JobStatus, progress: int):
    """Update job status and progress"""
    try:
        supabase.table("video_generation_jobs").update({
            "status": status,
            "progress": progress
        }).eq("id", job_id).execute()
    except Exception as e:
        print(f"Error updating job status: {e}")

def update_job_sora_id(job_id: str, sora_job_id: str):
    """Update job with Sora job ID"""
    try:
        supabase.table("video_generation_jobs").update({
            "sora_job_id": sora_job_id
        }).eq("id", job_id).execute()
    except Exception as e:
        print(f"Error updating job Sora ID: {e}")

def update_job_completion(job_id: str, video_url: str):
    """Update job as completed"""
    try:
        from datetime import datetime
        supabase.table("video_generation_jobs").update({
            "status": JobStatus.COMPLETED,
            "progress": 100,
            "output_video_url": video_url,
            "completed_at": datetime.utcnow().isoformat()
        }).eq("id", job_id).execute()
    except Exception as e:
        print(f"Error updating job completion: {e}")

def update_job_failure(job_id: str, error_message: str):
    """Update job as failed"""
    try:
        supabase.table("video_generation_jobs").update({
            "status": JobStatus.FAILED,
            "error_message": error_message
        }).eq("id", job_id).execute()
    except Exception as e:
        print(f"Error updating job failure: {e}")
