from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
import pandas as pd
from datetime import datetime
from app.db.session import get_db
from app.models.user import User
from app.models.task import Task, TaskStatus
from app.models.task_execution import TaskExecution
from app.schemas.analytics import ScheduleOptimization
from app.auth.jwt import get_current_user
from app.ml.features import extract_features, calculate_user_completion_rate, prepare_task_for_prediction
from app.ml.trainer import MLScheduler
from app.ml.predictor import optimize_schedule, rule_based_schedule

router = APIRouter(prefix="/api/v1/tasks/schedule", tags=["ML Scheduling"])

ml_scheduler = MLScheduler()
ml_scheduler.load()


@router.get("/optimize", response_model=ScheduleOptimization)
async def get_optimized_schedule(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get ML-optimized task schedule for today."""
    pending_result = await db.execute(
        select(Task).where(
            and_(Task.user_id == current_user.id, Task.status == TaskStatus.pending)
        )
    )
    pending_tasks = list(pending_result.scalars().all())
    
    if not pending_tasks:
        return ScheduleOptimization(
            optimized_tasks=[],
            total_predicted_duration=0.0,
            expected_completion_count=0,
            model_used="none"
        )
    
    exec_result = await db.execute(
        select(TaskExecution).join(Task).where(Task.user_id == current_user.id)
    )
    executions = list(exec_result.scalars().all())
    
    if len(executions) < 20:
        scheduled = rule_based_schedule(pending_tasks)
        optimized_tasks = [
            {
                "task_id": task.id,
                "title": task.title,
                "priority": task.priority.value,
                "predicted_duration": duration,
                "completion_probability": prob
            }
            for task, duration, prob in scheduled
        ]
        total_duration = sum(duration for _, duration, _ in scheduled)
        
        return ScheduleOptimization(
            optimized_tasks=optimized_tasks,
            total_predicted_duration=total_duration,
            expected_completion_count=len(optimized_tasks),
            model_used="rule_based"
        )
    
    all_tasks_result = await db.execute(
        select(Task).where(Task.user_id == current_user.id)
    )
    all_tasks = list(all_tasks_result.scalars().all())
    
    df = extract_features(all_tasks, executions)
    
    if len(df) >= 20:
        train_result = ml_scheduler.train(df)
        if train_result['status'] == 'success':
            ml_scheduler.save()
    
    current_time = datetime.utcnow()
    task_features = [prepare_task_for_prediction(task, current_time) for task in pending_tasks]
    features_df = pd.DataFrame(task_features)
    
    if ml_scheduler.model is not None:
        duration_predictions = ml_scheduler.predict_duration(features_df)
        completion_rate = calculate_user_completion_rate(executions)
        scheduled = optimize_schedule(pending_tasks, duration_predictions, completion_rate)
        model_used = "ml_random_forest"
    else:
        scheduled = rule_based_schedule(pending_tasks)
        model_used = "rule_based"
    
    optimized_tasks = [
        {
            "task_id": task.id,
            "title": task.title,
            "priority": task.priority.value,
            "predicted_duration": float(duration),
            "completion_probability": float(prob)
        }
        for task, duration, prob in scheduled
    ]
    
    total_duration = sum(duration for _, duration, _ in scheduled)
    
    return ScheduleOptimization(
        optimized_tasks=optimized_tasks,
        total_predicted_duration=float(total_duration),
        expected_completion_count=len(optimized_tasks),
        model_used=model_used
    )
