from supabase import create_client, Client
import os
from typing import Optional

class Database:
    def __init__(self):
        self.supabase: Optional[Client] = None
    
    def get_client(self) -> Client:
        if self.supabase is None:
            url = os.getenv("SUPABASE_URL")
            key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
            
            if not url or not key:
                raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set")
            
            self.supabase = create_client(url, key)
        
        return self.supabase

db = Database()

async def init_db():
    """Initialize database connection"""
    try:
        client = db.get_client()
        # Test connection
        client.table("profiles").select("id").limit(1).execute()
        print("Database connection established successfully")
    except Exception as e:
        print(f"Failed to connect to database: {e}")
        raise

def get_db() -> Client:
    """Dependency to get database client"""
    return db.get_client()
