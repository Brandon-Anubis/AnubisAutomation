from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from datetime import datetime
import logging
import pandas as pd
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.models.user import User
from app.models.task import Task, TaskStatus
from app.models.task_execution import TaskExecution
from app.ml.trainer import MLScheduler
from app.ml.features import extract_features, calculate_user_completion_rate, prepare_task_for_prediction
from app.ml.predictor import optimize_schedule, rule_based_schedule

logger = logging.getLogger(__name__)
scheduler = AsyncIOScheduler()

daily_schedules_cache = {}


async def generate_daily_schedules():
    """Generate optimized schedule for each user at 6 AM daily."""
    logger.info("Running daily schedule generation...")
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User))
        users = result.scalars().all()
        
        for user in users:
            logger.info(f"Generating schedule for user {user.email}")
            
            pending_result = await session.execute(
                select(Task).where(
                    Task.user_id == user.id,
                    Task.status == TaskStatus.pending
                )
            )
            pending_tasks = list(pending_result.scalars().all())
            
            if not pending_tasks:
                logger.info(f"No pending tasks for {user.email}")
                continue
            
            exec_result = await session.execute(
                select(TaskExecution).join(Task).where(Task.user_id == user.id)
            )
            executions = list(exec_result.scalars().all())
            
            if len(executions) < 20:
                logger.info(f"Using rule-based scheduling for {user.email} (insufficient data)")
                scheduled = rule_based_schedule(pending_tasks)
                model_used = "rule_based"
            else:
                all_tasks_result = await session.execute(
                    select(Task).where(Task.user_id == user.id)
                )
                all_tasks = list(all_tasks_result.scalars().all())
                
                df = extract_features(all_tasks, executions)
                ml_scheduler = MLScheduler()
                
                if len(df) >= 20:
                    train_result = ml_scheduler.train(df)
                    if train_result['status'] == 'success':
                        ml_scheduler.save()
                
                ml_scheduler.load()
                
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
                    model_used = "rule_based_fallback"
            
            schedule_data = {
                "user_id": user.id,
                "user_email": user.email,
                "generated_at": datetime.utcnow().isoformat(),
                "model_used": model_used,
                "tasks": [
                    {
                        "task_id": task.id,
                        "title": task.title,
                        "priority": task.priority.value,
                        "predicted_duration": float(pred_duration),
                        "completion_probability": float(comp_prob),
                        "rank": idx
                    }
                    for idx, (task, pred_duration, comp_prob) in enumerate(scheduled, 1)
                ]
            }
            
            daily_schedules_cache[user.id] = schedule_data
            
            logger.info(f"Generated & cached optimized schedule for {user.email} using {model_used} ({len(scheduled)} tasks):")
            for idx, (task, pred_duration, comp_prob) in enumerate(scheduled[:5], 1):
                logger.info(f"  {idx}. [{task.priority.value}] {task.title} - {pred_duration:.1f}min (prob: {comp_prob:.2f})")
            
            await session.commit()


async def retrain_ml_models():
    """Retrain ML models weekly with new data."""
    logger.info("Retraining ML models...")
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User))
        users = result.scalars().all()
        
        for user in users:
            exec_result = await session.execute(
                select(TaskExecution).join(Task).where(Task.user_id == user.id)
            )
            executions = list(exec_result.scalars().all())
            
            if len(executions) >= 20:
                all_tasks_result = await session.execute(
                    select(Task).where(Task.user_id == user.id)
                )
                all_tasks = list(all_tasks_result.scalars().all())
                
                df = extract_features(all_tasks, executions)
                
                if len(df) >= 20:
                    ml_scheduler = MLScheduler()
                    train_result = ml_scheduler.train(df)
                    if train_result['status'] == 'success':
                        ml_scheduler.save()
                        logger.info(f"Retrained model for user {user.email}: {train_result}")


def start_scheduler():
    """Start the background scheduler."""
    scheduler.add_job(
        generate_daily_schedules,
        trigger=CronTrigger(hour=6, minute=0),
        id="daily_schedule_generation",
        name="Generate daily schedules for all users",
        replace_existing=True
    )
    
    scheduler.add_job(
        retrain_ml_models,
        trigger=CronTrigger(day_of_week='sun', hour=0, minute=0),
        id="weekly_model_retraining",
        name="Retrain ML models weekly",
        replace_existing=True
    )
    
    scheduler.start()
    logger.info("Background scheduler started")
    
    logger.info("Generating initial schedules on startup...")
    import asyncio
    asyncio.create_task(generate_daily_schedules())


def stop_scheduler():
    """Stop the background scheduler."""
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Background scheduler stopped")
