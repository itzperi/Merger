# Merge Video Generation Backend

FastAPI backend for AI-powered video generation with encrypted photo storage and Sora API integration.

## Features

- **Encrypted Photo Storage**: Secure client-side encryption and storage of user photos
- **Video Generation**: Integration with Sora API for AI-powered video creation
- **Background Job Processing**: Celery-based job queue for video generation
- **Push Notifications**: Firebase Cloud Messaging for job completion notifications
- **RESTful API**: FastAPI-based API with automatic documentation

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   FastAPI       │    │   Supabase      │
│   (React)       │◄──►│   Backend       │◄──►│   Database      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Celery        │
                       │   Workers       │
                       └─────────────────┘
                                │
                    ┌───────────┼───────────┐
                    ▼           ▼           ▼
            ┌─────────────┐ ┌─────────┐ ┌─────────────┐
            │   Sora API  │ │  Redis  │ │  Firebase   │
            │             │ │  Queue  │ │     FCM     │
            └─────────────┘ └─────────┘ └─────────────┘
```

## Setup

### Prerequisites

- Python 3.8+
- Redis server
- Supabase project
- Sora API access
- Firebase project (for notifications)

### Installation

1. **Clone and navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Create virtual environment**:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment configuration**:
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

5. **Database setup**:
   - Run the Supabase migrations from the main project
   - Ensure your Supabase project has the required tables

### Configuration

Edit `.env` file with your configuration:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Redis Configuration
REDIS_URL=redis://localhost:6379/0

# Sora API Configuration
SORA_API_KEY=your-sora-api-key
SORA_API_URL=https://api.sora.com/v1

# Firebase Configuration
FIREBASE_SERVICE_ACCOUNT_PATH=path/to/service-account-key.json
```

## Running the Application

### Development Mode

1. **Start Redis server**:
   ```bash
   redis-server
   ```

2. **Start the FastAPI server**:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

3. **Start Celery workers** (in separate terminals):
   ```bash
   python start_worker.py
   ```

### Production Mode

1. **Start with Gunicorn**:
   ```bash
   gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
   ```

2. **Start Celery workers**:
   ```bash
   celery -A workers.celery_app worker --loglevel=info --concurrency=4
   ```

## API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Authentication
- `GET /api/auth/me` - Get current user info
- `POST /api/auth/refresh` - Refresh token

### Photos
- `GET /api/photos/` - Get user's encrypted photo
- `POST /api/photos/` - Upload encrypted photo
- `DELETE /api/photos/` - Delete user's photo
- `GET /api/photos/exists` - Check if user has a photo

### Templates
- `GET /api/templates/` - List templates
- `GET /api/templates/{id}` - Get specific template
- `POST /api/templates/{id}/use` - Use template
- `GET /api/templates/categories/list` - List categories

### Jobs
- `POST /api/jobs/` - Create video generation job
- `GET /api/jobs/` - Get user's jobs
- `GET /api/jobs/{id}` - Get specific job
- `PATCH /api/jobs/{id}` - Update job
- `DELETE /api/jobs/{id}` - Cancel job

## Background Jobs

The system uses Celery for background job processing:

### Video Generation Jobs
- **Queue**: `video_generation`
- **Task**: `workers.video_generation.generate_video`
- **Process**: Encrypts photos, calls Sora API, polls for completion

### Notification Jobs
- **Queue**: `notifications`
- **Task**: `workers.notifications.send_notification`
- **Process**: Sends push notifications via Firebase FCM

## Security Features

1. **Photo Encryption**: Client-side AES encryption before storage
2. **JWT Authentication**: Supabase-based authentication
3. **Row Level Security**: Database-level access control
4. **Input Validation**: Pydantic models for request validation
5. **Rate Limiting**: Built-in FastAPI rate limiting

## Monitoring

### Health Checks
- `GET /health` - API health status
- `GET /` - API information

### Logging
- Structured logging with Python's logging module
- Celery task logging
- Error tracking and reporting

## Deployment

### Docker Deployment

1. **Create Dockerfile**:
   ```dockerfile
   FROM python:3.9-slim
   WORKDIR /app
   COPY requirements.txt .
   RUN pip install -r requirements.txt
   COPY . .
   CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
   ```

2. **Docker Compose**:
   ```yaml
   version: '3.8'
   services:
     api:
       build: .
       ports:
         - "8000:8000"
       environment:
         - REDIS_URL=redis://redis:6379/0
       depends_on:
         - redis
     
     worker:
       build: .
       command: python start_worker.py
       environment:
         - REDIS_URL=redis://redis:6379/0
       depends_on:
         - redis
     
     redis:
       image: redis:alpine
       ports:
         - "6379:6379"
   ```

### Cloud Deployment

- **AWS**: Use ECS with Fargate for containers
- **Google Cloud**: Use Cloud Run for serverless deployment
- **Heroku**: Use Heroku Workers for background processing

## Troubleshooting

### Common Issues

1. **Redis Connection Error**:
   - Ensure Redis server is running
   - Check REDIS_URL configuration

2. **Supabase Connection Error**:
   - Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
   - Check network connectivity

3. **Sora API Error**:
   - Verify SORA_API_KEY is valid
   - Check API rate limits

4. **Firebase Notification Error**:
   - Verify FIREBASE_SERVICE_ACCOUNT_PATH
   - Check Firebase project configuration

### Debug Mode

Enable debug mode by setting:
```env
DEBUG=True
```

This will provide detailed error messages and stack traces.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License.
