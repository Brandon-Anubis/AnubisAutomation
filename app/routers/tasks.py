from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import Optional
from datetime import datetime
from app.db.session import get_db
from app.models.user import User
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.task_execution import TaskExecution
from app.schemas.task import (
    TaskCreate, TaskUpdate, Task as TaskSchema, TaskList,
    TaskExecutionStart, TaskExecutionComplete, TaskExecution as TaskExecutionSchema
)
from app.auth.jwt import get_current_user

router = APIRouter(prefix="/api/v1/tasks", tags=["Tasks"])


@router.post("", response_model=TaskSchema, status_code=status.HTTP_201_CREATED)
async def create_task(
    task_data: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new task."""
    new_task = Task(
        **task_data.model_dump(),
        user_id=current_user.id
    )
    db.add(new_task)
    await db.commit()
    await db.refresh(new_task)
    return new_task


@router.get("", response_model=TaskList)
async def list_tasks(
    status_filter: Optional[TaskStatus] = None,
    priority_filter: Optional[TaskPriority] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List user's tasks with optional filters and pagination."""
    query = select(Task).where(Task.user_id == current_user.id)
    
    if status_filter:
        query = query.where(Task.status == status_filter)
    if priority_filter:
        query = query.where(Task.priority == priority_filter)
    
    count_query = select(Task).where(Task.user_id == current_user.id)
    if status_filter:
        count_query = count_query.where(Task.status == status_filter)
    if priority_filter:
        count_query = count_query.where(Task.priority == priority_filter)
    
    total_result = await db.execute(count_query)
    total_count = len(total_result.scalars().all())
    
    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    tasks = result.scalars().all()
    
    return TaskList(
        tasks=tasks,
        total_count=total_count,
        page=page,
        per_page=per_page
    )


@router.get("/{task_id}", response_model=TaskSchema)
async def get_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get task details."""
    result = await db.execute(
        select(Task).where(and_(Task.id == task_id, Task.user_id == current_user.id))
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    return task


@router.put("/{task_id}", response_model=TaskSchema)
async def update_task(
    task_id: int,
    task_data: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a task."""
    result = await db.execute(
        select(Task).where(and_(Task.id == task_id, Task.user_id == current_user.id))
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    for field, value in task_data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    
    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a task."""
    result = await db.execute(
        select(Task).where(and_(Task.id == task_id, Task.user_id == current_user.id))
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    await db.delete(task)
    await db.commit()
    return None


@router.post("/{task_id}/execute", response_model=TaskExecutionSchema, status_code=status.HTTP_201_CREATED)
async def start_task_execution(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Mark task execution start."""
    result = await db.execute(
        select(Task).where(and_(Task.id == task_id, Task.user_id == current_user.id))
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    task.status = TaskStatus.in_progress
    
    execution = TaskExecution(task_id=task_id, started_at=datetime.utcnow())
    db.add(execution)
    await db.commit()
    await db.refresh(execution)
    
    return execution


@router.post("/{task_id}/complete", response_model=TaskExecutionSchema)
async def complete_task_execution(
    task_id: int,
    completion_data: TaskExecutionComplete,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Mark task complete with actual duration."""
    result = await db.execute(
        select(Task).where(and_(Task.id == task_id, Task.user_id == current_user.id))
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    exec_result = await db.execute(
        select(TaskExecution).where(
            and_(TaskExecution.task_id == task_id, TaskExecution.completed_at == None)
        ).order_by(TaskExecution.started_at.desc())
    )
    execution = exec_result.scalar_one_or_none()
    
    if not execution:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active execution found for this task"
        )
    
    execution.completed_at = datetime.utcnow()
    execution.actual_duration = completion_data.actual_duration
    execution.success = completion_data.success
    
    task.status = TaskStatus.completed if completion_data.success else TaskStatus.failed
    task.completed_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(execution)
    
    return execution
