import pandas as pd
from datetime import datetime
from typing import List, Dict
from app.models.task import Task
from app.models.task_execution import TaskExecution


def extract_features(tasks: List[Task], executions: List[TaskExecution]) -> pd.DataFrame:
    """Extract features from task execution history."""
    if not executions:
        return pd.DataFrame()
    
    features = []
    for execution in executions:
        task = next((t for t in tasks if t.id == execution.task_id), None)
        if not task or not execution.actual_duration:
            continue
        
        started_at = execution.started_at
        feature_dict = {
            'task_id': task.id,
            'hour_of_day': started_at.hour,
            'day_of_week': started_at.weekday(),
            'priority_level': ['low', 'medium', 'high', 'urgent'].index(task.priority.value),
            'estimated_duration': task.estimated_duration or 60.0,
            'actual_duration': execution.actual_duration,
            'success': 1 if execution.success else 0
        }
        features.append(feature_dict)
    
    return pd.DataFrame(features)


def calculate_user_completion_rate(executions: List[TaskExecution]) -> float:
    """Calculate user's historical completion rate."""
    if not executions:
        return 0.5
    
    successful = sum(1 for e in executions if e.success)
    return successful / len(executions) if executions else 0.5


def prepare_task_for_prediction(task: Task, current_time: datetime) -> Dict:
    """Prepare a single task for ML prediction."""
    return {
        'task_id': task.id,
        'hour_of_day': current_time.hour,
        'day_of_week': current_time.weekday(),
        'priority_level': ['low', 'medium', 'high', 'urgent'].index(task.priority.value),
        'estimated_duration': task.estimated_duration or 60.0,
    }
