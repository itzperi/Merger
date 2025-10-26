# Merge - AI-Powered Video Generation Platform

A full-stack application for creating personalized AI videos using encrypted photo storage and the Sora API. Users can upload their photos securely, choose from various templates, and generate custom videos with AI-powered scenarios.

## 🚀 Features

### Frontend (React + TypeScript)
- **Secure Photo Upload**: Client-side AES encryption before storage
- **Template Gallery**: Browse and filter AI video templates
- **Real-time Job Tracking**: Monitor video generation progress
- **Responsive Design**: Mobile-first UI with modern design
- **Photo Management**: Upload, replace, or delete encrypted photos

### Backend (FastAPI + Python)
- **RESTful API**: Comprehensive API with automatic documentation
- **Background Processing**: Celery-based job queue for video generation
- **Sora Integration**: AI video generation using Sora API
- **Push Notifications**: Firebase Cloud Messaging for job updates
- **Secure Storage**: Encrypted photo storage with Supabase

### Database (Supabase)
- **User Management**: Authentication and profile management
- **Encrypted Photos**: Secure storage of user photos
- **Video Jobs**: Track generation jobs and status
- **Templates**: Manage video templates and categories

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React App     │    │   FastAPI       │    │   Supabase      │
│   (Frontend)    │◄──►│   Backend       │◄──►│   Database      │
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

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Radix UI** for components
- **React Router** for navigation
- **TanStack Query** for data fetching
- **Crypto-JS** for encryption

### Backend
- **FastAPI** for API framework
- **Celery** for background tasks
- **Redis** for job queue
- **Supabase** for database and auth
- **Firebase Admin** for notifications
- **Pydantic** for data validation

### Database
- **Supabase PostgreSQL** for data storage
- **Row Level Security** for access control
- **Real-time subscriptions** for updates

## 📦 Installation

### Prerequisites
- Node.js 18+
- Python 3.8+
- Redis server
- Supabase account
- Sora API access
- Firebase project

### Frontend Setup

1. **Navigate to project root**:
   ```bash
   cd merge
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start development server**:
   ```bash
   npm run dev
   ```

### Backend Setup

1. **Navigate to backend directory**:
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

4. **Configure environment**:
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

5. **Start Redis server**:
   ```bash
   redis-server
   ```

6. **Start FastAPI server**:
   ```bash
   uvicorn main:app --reload
   ```

7. **Start Celery workers** (in separate terminal):
   ```bash
   python start_worker.py
   ```

### Database Setup

1. **Create Supabase project** and get your credentials
2. **Run migrations**:
   ```bash
   # Apply the migration files in supabase/migrations/
   ```

3. **Configure storage buckets** for encrypted photos and generated videos

## 🔧 Configuration

### Environment Variables

#### Frontend (.env)
```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_API_URL=http://localhost:8000
```

#### Backend (.env)
```env
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
REDIS_URL=redis://localhost:6379/0
SORA_API_KEY=your-sora-api-key
SORA_API_URL=https://api.sora.com/v1
FIREBASE_SERVICE_ACCOUNT_PATH=path/to/service-account-key.json
```

## 📱 Usage

### User Flow

1. **Upload Photo**: Users upload and encrypt their photos client-side
2. **Choose Template**: Browse and select from available video templates
3. **Enter Scenario**: Describe the desired video scenario
4. **Generate Video**: System creates video using Sora API
5. **Track Progress**: Real-time updates on generation progress
6. **Download Video**: Access completed videos

### API Endpoints

#### Authentication
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh token

#### Photos
- `GET /api/photos/` - Get user's encrypted photo
- `POST /api/photos/` - Upload encrypted photo
- `DELETE /api/photos/` - Delete photo

#### Templates
- `GET /api/templates/` - List templates
- `GET /api/templates/{id}` - Get template details

#### Jobs
- `POST /api/jobs/` - Create video generation job
- `GET /api/jobs/` - Get user's jobs
- `GET /api/jobs/{id}` - Get job status
- `DELETE /api/jobs/{id}` - Cancel job

## 🔒 Security Features

### Photo Encryption
- **Client-side encryption** using AES-256
- **Secure key management** with hashing
- **Encrypted storage** in Supabase
- **No plaintext photos** on server

### Authentication
- **JWT tokens** via Supabase Auth
- **Row Level Security** in database
- **API key protection** for external services

### Data Protection
- **Input validation** with Pydantic
- **SQL injection prevention** with Supabase
- **Rate limiting** on API endpoints
- **Secure headers** and CORS configuration

## 🚀 Deployment

### Frontend (Vercel/Netlify)
```bash
npm run build
# Deploy dist/ folder
```

### Backend (Railway/Heroku)
```bash
# Deploy backend/ directory
# Configure environment variables
# Start workers
```

### Database (Supabase)
- Use Supabase hosted database
- Configure storage buckets
- Set up RLS policies

## 📊 Monitoring

### Health Checks
- `GET /health` - API health status
- Celery worker monitoring
- Redis connection status

### Logging
- Structured logging with Python logging
- Error tracking and reporting
- Performance monitoring

## 🧪 Testing

### Frontend Tests
```bash
npm run test
```

### Backend Tests
```bash
pytest
```

### Integration Tests
```bash
# Test API endpoints
# Test job processing
# Test photo encryption
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review the API docs at `/docs`

## 🔮 Roadmap

### Phase 1 (Current)
- ✅ Basic video generation
- ✅ Photo encryption
- ✅ Job tracking
- ✅ Push notifications

### Phase 2 (Planned)
- 🔄 Advanced video editing
- 🔄 Batch processing
- 🔄 Custom templates
- 🔄 Analytics dashboard

### Phase 3 (Future)
- 📋 AI-powered video suggestions
- 📋 Social sharing features
- 📋 Mobile app
- 📋 Enterprise features

---

Built with ❤️ using React, FastAPI, and Supabase