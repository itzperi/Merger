import os
import httpx
import json
from typing import Dict, Any, Optional
from datetime import datetime

class SoraClient:
    """Client for interacting with Kie AI Sora 2 API"""
    
    def __init__(self):
        self.api_key = os.getenv("KIE_AI_API_KEY")
        self.base_url = "https://api.kie.ai/api/v1"
        self.timeout = 300  # 5 minutes timeout
        self.callback_url = os.getenv("CALLBACK_URL")  # Optional callback URL
        
        if not self.api_key:
            raise ValueError("KIE_AI_API_KEY environment variable is required")
    
    def generate_video(self, request: Dict[str, Any]) -> Dict[str, Any]:
        """Generate video using Kie AI Sora 2 API"""
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        # Prepare payload according to Kie AI Sora 2 API specification
        payload = {
            "model": "sora-2-text-to-video",
            "input": {
                "prompt": request["prompt"],
                "aspect_ratio": request.get("aspect_ratio", "landscape"),
                "n_frames": request.get("n_frames", "10"),
                "remove_watermark": request.get("remove_watermark", True)
            }
        }
        
        # Add callback URL if provided
        if self.callback_url:
            payload["callBackUrl"] = self.callback_url
        
        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.post(
                    f"{self.base_url}/jobs/createTask",
                    json=payload,
                    headers=headers
                )
                
                response.raise_for_status()
                result = response.json()
                
                if result.get("code") == 200:
                    return {
                        "success": True,
                        "task_id": result["data"]["taskId"],
                        "status": "waiting"
                    }
                else:
                    return {
                        "success": False,
                        "error": f"API Error {result.get('code')}: {result.get('msg', 'Unknown error')}"
                    }
                
        except httpx.HTTPStatusError as e:
            error_detail = "Unknown error"
            try:
                error_response = e.response.json()
                error_detail = error_response.get("msg", str(e.response.text))
            except:
                error_detail = str(e.response.text)
            
            return {
                "success": False,
                "error": f"HTTP {e.response.status_code}: {error_detail}"
            }
        except httpx.TimeoutException:
            return {
                "success": False,
                "error": "Request timeout"
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_job_status(self, task_id: str) -> Dict[str, Any]:
        """Get status of a Kie AI Sora 2 job"""
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
        }
        
        try:
            with httpx.Client(timeout=30) as client:
                response = client.get(
                    f"{self.base_url}/jobs/recordInfo",
                    params={"taskId": task_id},
                    headers=headers
                )
                
                response.raise_for_status()
                result = response.json()
                
                if result.get("code") == 200:
                    data = result["data"]
                    
                    # Parse result JSON if available
                    video_urls = []
                    if data.get("resultJson") and data["state"] == "success":
                        try:
                            result_data = json.loads(data["resultJson"])
                            video_urls = result_data.get("resultUrls", [])
                        except json.JSONDecodeError:
                            pass
                    
                    return {
                        "success": True,
                        "task_id": data["taskId"],
                        "status": data["state"],
                        "video_urls": video_urls,
                        "error": data.get("failMsg"),
                        "cost_time": data.get("costTime"),
                        "create_time": data.get("createTime"),
                        "complete_time": data.get("completeTime")
                    }
                else:
                    return {
                        "success": False,
                        "error": f"API Error {result.get('code')}: {result.get('msg', 'Unknown error')}"
                    }
                
        except httpx.HTTPStatusError as e:
            error_detail = "Unknown error"
            try:
                error_response = e.response.json()
                error_detail = error_response.get("msg", str(e.response.text))
            except:
                error_detail = str(e.response.text)
            
            return {
                "success": False,
                "error": f"HTTP {e.response.status_code}: {error_detail}"
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    def cancel_job(self, task_id: str) -> Dict[str, Any]:
        """Cancel a Kie AI Sora 2 job (Note: Kie AI API doesn't support cancellation)"""
        
        # Kie AI API doesn't provide a cancel endpoint
        # We'll return a message indicating this limitation
        return {
            "success": False,
            "error": "Kie AI Sora 2 API does not support job cancellation"
        }
    
    def list_jobs(self, limit: int = 10) -> Dict[str, Any]:
        """List user's Kie AI Sora 2 jobs (Note: Kie AI API doesn't support listing)"""
        
        # Kie AI API doesn't provide a list jobs endpoint
        # We'll return a message indicating this limitation
        return {
            "success": False,
            "error": "Kie AI Sora 2 API does not support listing jobs"
        }
    
    def parse_callback_data(self, callback_data: Dict[str, Any]) -> Dict[str, Any]:
        """Parse callback data from Kie AI webhook"""
        
        try:
            if callback_data.get("code") == 200:
                data = callback_data["data"]
                
                # Parse result JSON if available
                video_urls = []
                if data.get("resultJson") and data["state"] == "success":
                    try:
                        result_data = json.loads(data["resultJson"])
                        video_urls = result_data.get("resultUrls", [])
                    except json.JSONDecodeError:
                        pass
                
                return {
                    "success": True,
                    "task_id": data["taskId"],
                    "status": data["state"],
                    "video_urls": video_urls,
                    "error": data.get("failMsg"),
                    "cost_time": data.get("costTime"),
                    "create_time": data.get("createTime"),
                    "complete_time": data.get("completeTime")
                }
            else:
                return {
                    "success": False,
                    "error": f"Callback Error {callback_data.get('code')}: {callback_data.get('msg', 'Unknown error')}"
                }
                
        except Exception as e:
            return {
                "success": False,
                "error": f"Failed to parse callback data: {str(e)}"
            }
