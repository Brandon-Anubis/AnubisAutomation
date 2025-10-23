from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from app.models.task import TaskStatus, TaskPriority


class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.medium
    estimated_duration: Optional[float] = None
    deadline: Optional[datetime] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TaskPriority] = None
    estimated_duration: Optional[float] = None
    deadline: Optional[datetime] = None
    status: Optional[TaskStatus] = None


class Task(TaskBase):
    id: int
    status: TaskStatus
    user_id: int
    created_at: datetime
    completed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class TaskList(BaseModel):
    tasks: list[Task]
    total_count: int
    page: int
    per_page: int


class TaskExecutionStart(BaseModel):
    pass


class TaskExecutionComplete(BaseModel):
    actual_duration: float
    success: bool = True


class TaskExecution(BaseModel):
    id: int
    task_id: int
    started_at: datetime
    completed_at: Optional[datetime] = None
    actual_duration: Optional[float] = None
    success: bool
    
    class Config:
        from_attributes = True
