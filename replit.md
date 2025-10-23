# Task Automation API with ML-Powered Scheduling

## Overview

This is a production-ready FastAPI application that provides intelligent task management with machine learning-powered scheduling optimization. The system allows users to create and manage tasks, track their execution history, and receive ML-based recommendations for optimal task scheduling based on historical performance data.

The application uses a RandomForest regression model to predict task durations and optimize daily schedules, with fallback to rule-based scheduling when insufficient training data is available (minimum 20 historical executions required).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Web Framework & API Design

**Choice**: FastAPI with async/await pattern  
**Rationale**: Modern Python web framework with native async support, automatic OpenAPI documentation, and Pydantic integration for request/response validation. The entire application uses async operations throughout the stack for better concurrency handling.

**Key patterns**:
- RESTful API design with versioned endpoints (`/api/v1/`)
- JWT-based authentication with OAuth2 password flow
- Dependency injection for database sessions and current user
- Lifespan context manager for startup/shutdown tasks
- CORS middleware for cross-origin requests

### Database Architecture

**Choice**: SQLAlchemy 2.0 with async support  
**Rationale**: Type-safe ORM with first-class async support via asyncpg/aiosqlite drivers. Uses declarative base models with relationship mapping.

**Database models**:
- **User**: Authentication and ownership (id, email, hashed_password, created_at)
- **Task**: Core task entity with status tracking (pending/in_progress/completed/failed) and priority levels (low/medium/high/urgent)
- **TaskExecution**: Historical execution tracking for ML training (started_at, completed_at, actual_duration, success)

**Relationships**: One-to-many from User→Task, one-to-many from Task→TaskExecution with cascading deletes

**Database flexibility**: Configured to support both SQLite (development) and PostgreSQL (production) via environment variable. Connection URL automatically converted to async format (postgresql+asyncpg://).

### Authentication & Security

**Choice**: JWT tokens with bcrypt password hashing  
**Rationale**: Stateless authentication suitable for API-first architecture. Uses python-jose for JWT encoding/decoding and passlib with bcrypt for secure password storage.

**Flow**:
1. User registers with email/password → password hashed with bcrypt
2. Login returns JWT token with configurable expiration (default 30 minutes)
3. Protected endpoints validate token via OAuth2PasswordBearer dependency
4. Current user extracted from token and loaded from database per request

### Machine Learning Engine

**Choice**: Scikit-learn RandomForestRegressor  
**Rationale**: Robust ensemble method that handles non-linear relationships well without requiring feature scaling. Better than LinearRegression for capturing complex patterns in task completion behavior.

**Feature engineering**:
- Temporal: hour_of_day, day_of_week
- Task attributes: priority_level (0-3 encoding), estimated_duration
- Target variable: actual_duration from historical executions

**Training requirements**:
- Minimum 20 historical task executions to train model
- 80/20 train/test split with StandardScaler normalization
- Model persisted to disk for reuse across application restarts

**Prediction & optimization**:
- Predicts task duration for pending tasks
- Calculates completion probability based on user's historical success rate
- Optimizes schedule by scoring tasks: `priority_weight × completion_probability`
- Falls back to rule-based scheduling (priority + deadline) when model unavailable

### Background Job Scheduling

**Choice**: APScheduler with AsyncIOScheduler  
**Rationale**: Native async scheduler that integrates cleanly with FastAPI's event loop. Supports cron-style triggers for recurring tasks.

**Scheduled jobs**:
- **Daily schedule generation**: Runs at 6 AM daily, generates optimized task schedules for all users
- **Weekly model retraining**: Runs Sundays at midnight, retrains ML models with updated execution data

**Implementation**: Scheduler started/stopped via FastAPI lifespan context manager to ensure clean shutdown.

### API Structure

**Router organization**:
- `/auth`: Registration and login
- `/tasks`: CRUD operations, task execution tracking
- `/tasks/schedule`: ML-optimized scheduling
- `/analytics`: Completion rates, duration accuracy, productivity trends

**Response models**: All endpoints use Pydantic schemas for validation and serialization, with `from_attributes=True` for ORM model conversion.

**Pagination**: List endpoints support page/per_page query parameters (default 20 items, max 100).

### Data Validation

**Choice**: Pydantic v2 with settings management  
**Rationale**: Type-safe validation with automatic OpenAPI schema generation. Settings loaded from environment variables with fallback defaults.

**Key patterns**:
- Separate schemas for Create/Update/Response operations
- Enum validation for status and priority fields
- EmailStr validation for user emails
- ConfigDict for Pydantic v2 compatibility

## External Dependencies

### Core Framework
- **FastAPI 0.109**: Web framework with async support
- **Uvicorn**: ASGI server with auto-reload for development
- **Pydantic**: Data validation and settings management

### Database
- **SQLAlchemy 2.0**: Async ORM with type hints
- **asyncpg**: PostgreSQL async driver
- **aiosqlite**: SQLite async driver (development fallback)
- **Alembic**: Database migrations (configured but not actively used - tables created via Base.metadata.create_all)

### Authentication
- **python-jose**: JWT token creation/validation with cryptographic signing
- **passlib**: Password hashing with bcrypt backend
- **python-multipart**: Form data parsing for OAuth2 password flow

### Machine Learning
- **scikit-learn**: RandomForest regression model
- **pandas**: DataFrame operations for feature engineering
- **numpy**: Numerical operations and array handling

### Background Processing
- **APScheduler**: Cron-style job scheduling with async executor

### Utilities
- **python-dotenv**: Environment variable loading from .env files
- **email-validator**: Email address validation for Pydantic EmailStr type

### Configuration
Environment variables expected:
- `DATABASE_URL`: Database connection string (defaults to SQLite)
- `SECRET_KEY`: JWT signing key (must be changed in production)
- `ALGORITHM`: JWT algorithm (default HS256)
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Token validity period (default 30)