import os
from celery import current_task
from firebase_admin import credentials, messaging, initialize_app
from typing import Dict, Any, Optional

from .celery_app import celery_app

# Initialize Firebase Admin SDK
def init_firebase():
    """Initialize Firebase Admin SDK"""
    try:
        # Check if already initialized
        if not hasattr(init_firebase, '_initialized'):
            # You can use a service account key file or environment variables
            # For production, use environment variables or a secure key management system
            service_account_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH")
            
            if service_account_path and os.path.exists(service_account_path):
                cred = credentials.Certificate(service_account_path)
                initialize_app(cred)
            else:
                # Use default credentials (for Google Cloud environments)
                initialize_app()
            
            init_firebase._initialized = True
            print("Firebase Admin SDK initialized successfully")
    except Exception as e:
        print(f"Failed to initialize Firebase Admin SDK: {e}")

@celery_app.task(bind=True, name="workers.notifications.send_notification")
def send_notification(self, user_id: str, title: str, body: str, data: Optional[Dict[str, Any]] = None):
    """Send push notification to user"""
    
    try:
        # Initialize Firebase if not already done
        init_firebase()
        
        # Get user's FCM token from database
        fcm_token = get_user_fcm_token(user_id)
        
        if not fcm_token:
            print(f"No FCM token found for user {user_id}")
            return {"success": False, "error": "No FCM token found"}
        
        # Create notification message
        message = messaging.Message(
            notification=messaging.Notification(
                title=title,
                body=body
            ),
            data=data or {},
            token=fcm_token
        )
        
        # Send notification
        response = messaging.send(message)
        print(f"Successfully sent notification to user {user_id}: {response}")
        
        return {"success": True, "message_id": response}
        
    except Exception as e:
        print(f"Failed to send notification to user {user_id}: {e}")
        return {"success": False, "error": str(e)}

@celery_app.task(bind=True, name="workers.notifications.send_bulk_notification")
def send_bulk_notification(self, user_ids: list, title: str, body: str, data: Optional[Dict[str, Any]] = None):
    """Send push notification to multiple users"""
    
    try:
        # Initialize Firebase if not already done
        init_firebase()
        
        # Get FCM tokens for all users
        fcm_tokens = get_users_fcm_tokens(user_ids)
        
        if not fcm_tokens:
            print("No FCM tokens found for any users")
            return {"success": False, "error": "No FCM tokens found"}
        
        # Create multicast message
        message = messaging.MulticastMessage(
            notification=messaging.Notification(
                title=title,
                body=body
            ),
            data=data or {},
            tokens=fcm_tokens
        )
        
        # Send notifications
        response = messaging.send_multicast(message)
        print(f"Successfully sent notifications to {response.success_count} users")
        
        return {
            "success": True,
            "success_count": response.success_count,
            "failure_count": response.failure_count
        }
        
    except Exception as e:
        print(f"Failed to send bulk notification: {e}")
        return {"success": False, "error": str(e)}

def get_user_fcm_token(user_id: str) -> Optional[str]:
    """Get user's FCM token from database"""
    try:
        from ..api.database import db
        client = db.get_client()
        
        response = client.table("user_fcm_tokens").select("fcm_token").eq("user_id", user_id).single().execute()
        
        if response.data:
            return response.data["fcm_token"]
        
        return None
        
    except Exception as e:
        print(f"Error getting FCM token for user {user_id}: {e}")
        return None

def get_users_fcm_tokens(user_ids: list) -> list:
    """Get FCM tokens for multiple users"""
    try:
        from ..api.database import db
        client = db.get_client()
        
        response = client.table("user_fcm_tokens").select("fcm_token").in_("user_id", user_ids).execute()
        
        return [token["fcm_token"] for token in response.data if token["fcm_token"]]
        
    except Exception as e:
        print(f"Error getting FCM tokens for users: {e}")
        return []

def register_fcm_token(user_id: str, fcm_token: str) -> bool:
    """Register or update user's FCM token"""
    try:
        from ..api.database import db
        client = db.get_client()
        
        # Check if token already exists
        existing = client.table("user_fcm_tokens").select("id").eq("user_id", user_id).execute()
        
        if existing.data:
            # Update existing token
            client.table("user_fcm_tokens").update({
                "fcm_token": fcm_token,
                "updated_at": "now()"
            }).eq("user_id", user_id).execute()
        else:
            # Insert new token
            client.table("user_fcm_tokens").insert({
                "user_id": user_id,
                "fcm_token": fcm_token
            }).execute()
        
        return True
        
    except Exception as e:
        print(f"Error registering FCM token for user {user_id}: {e}")
        return False

def unregister_fcm_token(user_id: str) -> bool:
    """Unregister user's FCM token"""
    try:
        from ..api.database import db
        client = db.get_client()
        
        client.table("user_fcm_tokens").delete().eq("user_id", user_id).execute()
        
        return True
        
    except Exception as e:
        print(f"Error unregistering FCM token for user {user_id}: {e}")
        return False
