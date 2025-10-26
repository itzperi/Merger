from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class JobStatus(str, Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

# Photo Models
class EncryptedPhotoResponse(BaseModel):
    id: str
    user_id: str
    file_name: str
    file_size: int
    mime_type: str
    created_at: datetime
    updated_at: datetime

class PhotoUploadRequest(BaseModel):
    encrypted_data: str = Field(..., description="Base64 encoded encrypted photo data")
    encryption_key_hash: str = Field(..., description="Hash of the encryption key")
    file_name: str = Field(..., description="Original file name")
    file_size: int = Field(..., description="File size in bytes")
    mime_type: str = Field(..., description="MIME type of the file")

# Template Models
class TemplateResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    category: str
    thumbnail_url: str
    video_url: Optional[str]
    price: Optional[float]
    views: Optional[int]
    trending: Optional[bool]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

# Job Models
class CreateJobRequest(BaseModel):
    template_id: str = Field(..., description="ID of the template to use")
    scenario_text: str = Field(..., description="Scenario description for the video")
    encrypted_photo_id: Optional[str] = Field(None, description="ID of the encrypted photo to use")
    # Kie AI Sora 2 specific parameters
    aspect_ratio: Optional[str] = Field("landscape", description="Video aspect ratio (portrait/landscape)")
    duration: Optional[str] = Field("10", description="Video duration in seconds (10/15)")
    remove_watermark: Optional[bool] = Field(True, description="Remove watermark from generated video")

class JobResponse(BaseModel):
    id: str
    user_id: str
    template_id: str
    encrypted_photo_id: Optional[str]
    scenario_text: str
    status: JobStatus
    progress: int = Field(..., ge=0, le=100)
    error_message: Optional[str]
    sora_job_id: Optional[str]
    output_video_url: Optional[str]
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime]

class JobUpdateRequest(BaseModel):
    status: Optional[JobStatus]
    progress: Optional[int] = Field(None, ge=0, le=100)
    error_message: Optional[str]
    sora_job_id: Optional[str]
    output_video_url: Optional[str]
    completed_at: Optional[datetime]

# Kie AI Sora 2 API Models
class SoraVideoRequest(BaseModel):
    prompt: str = Field(..., max_length=5000, description="Text prompt describing the desired video motion")
    aspect_ratio: str = Field(default="landscape", regex="^(portrait|landscape)$", description="Video aspect ratio")
    n_frames: str = Field(default="10", regex="^(10|15)$", description="Number of frames (10s or 15s)")
    remove_watermark: bool = Field(default=True, description="Remove watermarks from generated video")

class SoraVideoResponse(BaseModel):
    task_id: str
    status: str
    video_urls: Optional[List[str]] = None
    error: Optional[str] = None
    cost_time: Optional[int] = None
    create_time: Optional[int] = None
    complete_time: Optional[int] = None

class KieAICallbackData(BaseModel):
    code: int
    msg: str
    data: Dict[str, Any]

# Notification Models
class NotificationRequest(BaseModel):
    user_id: str
    title: str
    body: str
    data: Optional[dict] = None

# Response Models
class SuccessResponse(BaseModel):
    success: bool = True
    message: str
    data: Optional[dict] = None

class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    details: Optional[dict] = None
