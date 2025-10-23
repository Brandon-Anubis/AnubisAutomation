# Task Automation API with ML-Powered Scheduling

A production-ready full-stack application that provides intelligent task management with machine learning-powered scheduling optimization, featuring a modern React frontend and FastAPI backend.

## Features

- **JWT Authentication** - Secure user registration and login
- **Task Management** - Full CRUD operations with filtering and pagination
- **Task Execution Tracking** - Track task start/completion times and durations
- **ML-Powered Scheduling** - RandomForest model predicts task durations and optimizes schedules
- **Analytics Dashboard** - Visual charts for completion rates, duration accuracy, productivity trends
- **Background Jobs** - Automated daily schedule generation and weekly model retraining
- **Modern UI** - Responsive React frontend with Chakra UI
- **Production-Ready** - PostgreSQL database, async operations, comprehensive validation

## Tech Stack

### Backend
- **FastAPI 0.109** - Modern async web framework
- **PostgreSQL** - Production database with async support (asyncpg)
- **SQLAlchemy 2.0** - Async ORM with type hints
- **Scikit-learn** - ML model (RandomForestRegressor)
- **JWT** - Secure authentication with bcrypt password hashing
- **APScheduler** - Background job scheduling
- **Pydantic** - Request/response validation

### Frontend
- **React 18** - Modern UI library with TypeScript
- **Vite** - Fast development server and build tool
- **Chakra UI** - Accessible component library
- **React Router** - Client-side routing
- **React Query** - Server state management with caching
- **Zustand** - Global state management
- **Recharts** - Data visualization

## Quick Start

### 1. Installation

```bash
pip install -r requirements.txt
```

### 2. Database Setup

The application automatically creates database tables on startup. PostgreSQL database is configured via environment variables:

```bash
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

### 3. Seed Database with Test Data

Run the seed script to create test users and historical data for ML training:

```bash
python seed.py
```

This creates:
- 2 test users (alice@example.com, bob@example.com)
- 50 historical task executions per user (for ML training)
- 10 pending tasks per user

**Test Credentials:**
- Email: `alice@example.com` | Password: `password123`
- Email: `bob@example.com` | Password: `password123`

### 4. Run the Application

The application consists of two parts: backend API and frontend UI.

#### Backend API (Port 8000)
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### Frontend UI (Port 5000)
```bash
cd client
npm install  # First time only
npm run dev
```

**Access the application:**
- **Frontend UI**: http://localhost:5000 (main application)
- **Backend API Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

**Login with test account:**
- Email: `alice@example.com`
- Password: `password123`

## API Documentation

### Authentication Endpoints

#### Register New User
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepass123"
  }'
```

#### Login (Get JWT Token)
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=alice@example.com&password=password123"
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

### Task Endpoints

**Note:** All task endpoints require authentication. Include the JWT token in the Authorization header:
```bash
-H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Create Task
```bash
curl -X POST http://localhost:5000/api/v1/tasks \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Implement new feature",
    "description": "Add user profile functionality",
    "priority": "high",
    "estimated_duration": 120,
    "deadline": "2024-12-31T23:59:59"
  }'
```

#### List Tasks (with filters)
```bash
# All tasks
curl -X GET http://localhost:8000/api/v1/tasks \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by status
curl -X GET "http://localhost:5000/api/v1/tasks?status_filter=pending" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by priority with pagination
curl -X GET "http://localhost:5000/api/v1/tasks?priority_filter=high&page=1&per_page=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Get Task Details
```bash
curl -X GET http://localhost:5000/api/v1/tasks/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Update Task
```bash
curl -X PUT http://localhost:5000/api/v1/tasks/1 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated title",
    "status": "in_progress",
    "priority": "urgent"
  }'
```

#### Delete Task
```bash
curl -X DELETE http://localhost:5000/api/v1/tasks/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Task Execution Endpoints

#### Start Task Execution
```bash
curl -X POST http://localhost:5000/api/v1/tasks/1/execute \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Complete Task Execution
```bash
curl -X POST http://localhost:5000/api/v1/tasks/1/complete \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "actual_duration": 95.5,
    "success": true
  }'
```

### ML Scheduling Endpoints

#### Get Optimized Schedule (On-Demand)
**Primary endpoint** - Generates a fresh optimized schedule using ML whenever you request it.

```bash
curl -X GET http://localhost:5000/api/v1/tasks/schedule/optimize \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:
```json
{
  "optimized_tasks": [
    {
      "task_id": 5,
      "title": "Fix critical bug",
      "priority": "urgent",
      "predicted_duration": 87.3,
      "completion_probability": 0.92
    },
    {
      "task_id": 3,
      "title": "Code review",
      "priority": "high",
      "predicted_duration": 45.2,
      "completion_probability": 0.89
    }
  ],
  "total_predicted_duration": 342.7,
  "expected_completion_count": 6,
  "model_used": "ml_random_forest"
}
```

#### Get Daily Schedule (Cached)
Returns the pre-computed schedule generated by the background job (runs at 6 AM daily and on startup).

```bash
curl -X GET http://localhost:5000/api/v1/tasks/schedule/daily \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:
```json
{
  "user_id": 1,
  "user_email": "alice@example.com",
  "generated_at": "2024-01-15T06:00:00",
  "model_used": "ml_random_forest",
  "tasks": [
    {
      "task_id": 5,
      "title": "Fix critical bug",
      "priority": "urgent",
      "predicted_duration": 87.3,
      "completion_probability": 0.92,
      "rank": 1
    }
  ]
}
```

**Note:** The `/daily` endpoint retrieves cached schedules from the background job. If no schedule has been generated yet, use the `/optimize` endpoint instead.

### Analytics Endpoints

#### Completion Rate
```bash
curl -X GET http://localhost:5000/api/v1/analytics/completion-rate \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:
```json
{
  "total_tasks": 60,
  "completed_tasks": 50,
  "completed_on_time": 42,
  "completion_rate": 83.33
}
```

#### Duration Accuracy
```bash
curl -X GET http://localhost:5000/api/v1/analytics/duration-accuracy \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Productivity Trend (Last 30 Days)
```bash
curl -X GET http://localhost:5000/api/v1/analytics/productivity-trend \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Priority Distribution
```bash
curl -X GET http://localhost:5000/api/v1/analytics/priority-distribution \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:
```json
{
  "low": 15,
  "medium": 25,
  "high": 18,
  "urgent": 7
}
```

## ML Model Explanation

### How It Works

The ML scheduling engine uses a **RandomForestRegressor** to predict task completion times and optimize your schedule.

#### Feature Engineering

The model uses these features from your task execution history:
- **Time of Day** - Hour when task was started (0-23)
- **Day of Week** - Weekday pattern (0=Monday, 6=Sunday)
- **Priority Level** - Encoded priority (0=low, 1=medium, 2=high, 3=urgent)
- **Estimated Duration** - Your initial time estimate

#### Training Process

1. **Data Collection**: System collects actual task execution data
2. **Minimum Data**: Requires at least 20 historical executions to train
3. **Feature Normalization**: StandardScaler normalizes features
4. **Model Training**: 80/20 train/test split with RandomForest
5. **Weekly Retraining**: Background job retrains model with new data every Sunday

#### Scheduling Algorithm

1. **Predict Duration**: ML model predicts how long each pending task will take
2. **Calculate Priority Score**: Combines priority level with completion probability
3. **Deadline Awareness**: Reduces probability for tasks with tight deadlines
4. **Optimize Order**: Returns tasks sorted by priority score (urgent + high probability first)

#### Fallback Strategy

If insufficient data (<20 executions) or model unavailable:
- Uses rule-based scheduling
- Sorts by priority level + deadline
- Uses estimated durations as-is

## Background Jobs

### Daily Schedule Generation
- Generates optimized schedule for each user
- Runs on **application startup** (for immediate availability)
- Runs daily at **6:00 AM** local time
- Results cached in memory and accessible via `/api/v1/tasks/schedule/daily`

### Weekly Model Retraining (Sunday Midnight)
- Retrains ML models with accumulated data
- Runs every Sunday at 00:00
- Updates model files in `models/` directory

## Project Structure

```
.
├── app/
│   ├── main.py              # FastAPI application & lifespan
│   ├── config.py            # Settings & environment variables
│   ├── scheduler.py         # Background job scheduler
│   ├── auth/                # Authentication utilities
│   │   ├── jwt.py          # JWT token creation & validation
│   │   └── password.py     # Password hashing with bcrypt
│   ├── db/                  # Database configuration
│   │   ├── base.py         # SQLAlchemy base class
│   │   └── session.py      # Async session management
│   ├── models/              # SQLAlchemy ORM models
│   │   ├── user.py
│   │   ├── task.py
│   │   └── task_execution.py
│   ├── schemas/             # Pydantic request/response models
│   │   ├── user.py
│   │   ├── task.py
│   │   └── analytics.py
│   ├── routers/             # API endpoint routers
│   │   ├── auth.py         # /api/v1/auth/*
│   │   ├── tasks.py        # /api/v1/tasks/*
│   │   ├── analytics.py    # /api/v1/analytics/*
│   │   └── ml.py           # /api/v1/tasks/schedule/*
│   └── ml/                  # Machine learning components
│       ├── features.py     # Feature engineering
│       ├── trainer.py      # ML model training
│       └── predictor.py    # Scheduling optimization
├── models/                  # Trained ML model artifacts
├── seed.py                  # Database seeding script
├── requirements.txt         # Python dependencies
└── README.md               # This file
```

## Development

### Running Tests
```bash
# Install test dependencies
pip install pytest pytest-asyncio httpx

# Run tests (when implemented)
pytest
```

### API Response Formats

All responses follow consistent patterns:

**Success (200/201):**
```json
{
  "id": 1,
  "field": "value",
  ...
}
```

**Error (4xx/5xx):**
```json
{
  "detail": "Error message"
}
```

**Paginated Lists:**
```json
{
  "tasks": [...],
  "total_count": 45,
  "page": 1,
  "per_page": 20
}
```

## Best Practices Implemented

- ✅ Async/await for all database operations
- ✅ Type hints throughout codebase (PEP 484)
- ✅ Pydantic validation for all requests/responses
- ✅ JWT authentication with secure password hashing
- ✅ Proper HTTP status codes (201 for creation, 204 for deletion)
- ✅ RESTful API design with versioning (/api/v1/)
- ✅ Comprehensive error handling with HTTPException
- ✅ CORS enabled for frontend integration
- ✅ OpenAPI documentation (auto-generated)
- ✅ Database connection pooling
- ✅ Environment variable configuration
- ✅ ML model versioning and persistence
- ✅ Feature normalization/scaling
- ✅ Background job scheduling

## Production Deployment

### Environment Variables

Set these in production:
```bash
DATABASE_URL=postgresql+asyncpg://user:pass@host:port/db?ssl=require
SECRET_KEY=your-very-secure-random-key-min-32-chars
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

### Security Checklist

- [ ] Change SECRET_KEY to cryptographically random value
- [ ] Use strong passwords for database
- [ ] Enable SSL/TLS for database connections
- [ ] Set appropriate CORS origins (not "*")
- [ ] Use HTTPS in production
- [ ] Implement rate limiting
- [ ] Regular security audits
- [ ] Monitor ML model performance

## License

MIT License - feel free to use this project for learning and production applications.

## Support

For issues or questions:
1. Check the interactive API docs at `/docs`
2. Review this README
3. Examine the code examples above
