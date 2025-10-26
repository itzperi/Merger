#!/usr/bin/env python3
"""
Script to start Celery workers for video generation and notifications
"""

import os
import sys
from celery import Celery

# Add the backend directory to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from workers.celery_app import celery_app

if __name__ == "__main__":
    # Start the worker
    celery_app.worker_main([
        "worker",
        "--loglevel=info",
        "--concurrency=2",
        "--queues=video_generation,notifications",
        "--hostname=merge-worker@%h"
    ])
