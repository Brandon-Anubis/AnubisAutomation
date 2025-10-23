from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from datetime import datetime, timedelta
from typing import Dict
from app.db.session import get_db
from app.models.user import User
from app.models.task import Task, TaskStatus
from app.models.task_execution import TaskExecution
from app.schemas.analytics import (
    CompletionRate, DurationAccuracy, ProductivityTrend, PriorityDistribution
)
from app.auth.jwt import get_current_user

router = APIRouter(prefix="/api/v1/analytics", tags=["Analytics"])


@router.get("/completion-rate", response_model=CompletionRate)
async def get_completion_rate(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get overall completion rate statistics."""
    total_result = await db.execute(
        select(func.count(Task.id)).where(Task.user_id == current_user.id)
    )
    total_tasks = total_result.scalar() or 0
    
    completed_result = await db.execute(
        select(func.count(Task.id)).where(
            and_(Task.user_id == current_user.id, Task.status == TaskStatus.completed)
        )
    )
    completed_tasks = completed_result.scalar() or 0
    
    on_time_result = await db.execute(
        select(func.count(Task.id)).where(
            and_(
                Task.user_id == current_user.id,
                Task.status == TaskStatus.completed,
                Task.completed_at <= Task.deadline
            )
        )
    )
    completed_on_time = on_time_result.scalar() or 0
    
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0.0
    
    return CompletionRate(
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        completed_on_time=completed_on_time,
        completion_rate=completion_rate
    )


@router.get("/duration-accuracy", response_model=DurationAccuracy)
async def get_duration_accuracy(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get estimated vs actual duration accuracy."""
    result = await db.execute(
        select(Task, TaskExecution).join(
            TaskExecution, Task.id == TaskExecution.task_id
        ).where(
            and_(
                Task.user_id == current_user.id,
                Task.estimated_duration != None,
                TaskExecution.actual_duration != None
            )
        )
    )
    records = result.all()
    
    if not records:
        return DurationAccuracy(
            total_executions=0,
            average_accuracy=0.0,
            average_estimated=0.0,
            average_actual=0.0
        )
    
    total_estimated = sum(task.estimated_duration for task, _ in records)
    total_actual = sum(execution.actual_duration for _, execution in records)
    count = len(records)
    
    avg_estimated = total_estimated / count
    avg_actual = total_actual / count
    accuracy = (1 - abs(avg_estimated - avg_actual) / avg_estimated * 100) if avg_estimated > 0 else 0.0
    
    return DurationAccuracy(
        total_executions=count,
        average_accuracy=accuracy,
        average_estimated=avg_estimated,
        average_actual=avg_actual
    )


@router.get("/productivity-trend", response_model=ProductivityTrend)
async def get_productivity_trend(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get tasks completed per day for last 30 days."""
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    
    result = await db.execute(
        select(Task).where(
            and_(
                Task.user_id == current_user.id,
                Task.status == TaskStatus.completed,
                Task.completed_at >= thirty_days_ago
            )
        )
    )
    tasks = result.scalars().all()
    
    daily_counts: Dict[str, int] = {}
    for task in tasks:
        if task.completed_at:
            date_str = task.completed_at.strftime("%Y-%m-%d")
            daily_counts[date_str] = daily_counts.get(date_str, 0) + 1
    
    total_completed = len(tasks)
    average_per_day = total_completed / 30 if total_completed > 0 else 0.0
    
    return ProductivityTrend(
        daily_counts=daily_counts,
        average_per_day=average_per_day
    )


@router.get("/priority-distribution", response_model=PriorityDistribution)
async def get_priority_distribution(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get count by priority level."""
    result = await db.execute(
        select(Task).where(Task.user_id == current_user.id)
    )
    tasks = result.scalars().all()
    
    distribution = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    for task in tasks:
        distribution[task.priority.value] += 1
    
    return PriorityDistribution(**distribution)
