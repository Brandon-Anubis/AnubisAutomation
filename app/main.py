from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.routers import auth, tasks, analytics, ml
from app.db.session import engine
from app.db.base import Base
from app.models import user, task, task_execution
from app.scheduler import start_scheduler, stop_scheduler, generate_daily_schedules
import logging

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    start_scheduler()
    logger.info("Generating initial schedules on startup...")
    await generate_daily_schedules()
    yield
    stop_scheduler()
    await engine.dispose()


app = FastAPI(
    title="Task Automation API",
    description="Production-ready Task Automation API with ML-powered scheduling",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tasks.router)
app.include_router(analytics.router)
app.include_router(ml.router)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Task Automation API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}
