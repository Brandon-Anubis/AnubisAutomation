import pandas as pd
from datetime import datetime
from typing import List, Tuple
from app.models.task import Task, TaskStatus
from app.ml.features import prepare_task_for_prediction


def optimize_schedule(
    tasks: List[Task],
    duration_predictions: List[float],
    completion_rate: float
) -> List[Tuple[Task, float, float]]:
    """
    Optimize task schedule based on ML predictions.
    Returns list of (task, predicted_duration, completion_probability).
    """
    scheduled_tasks = []
    
    for task, predicted_duration in zip(tasks, duration_predictions):
        priority_weights = {
            'urgent': 4.0,
            'high': 3.0,
            'medium': 2.0,
            'low': 1.0
        }
        
        priority_weight = priority_weights.get(task.priority.value, 2.0)
        
        completion_probability = completion_rate
        if task.deadline:
            time_until_deadline = (task.deadline - datetime.utcnow()).total_seconds() / 3600
            if time_until_deadline < predicted_duration:
                completion_probability *= 0.5
        
        score = priority_weight * completion_probability
        
        scheduled_tasks.append((task, predicted_duration, completion_probability, score))
    
    scheduled_tasks.sort(key=lambda x: x[3], reverse=True)
    
    return [(task, pred_dur, comp_prob) for task, pred_dur, comp_prob, _ in scheduled_tasks]


def rule_based_schedule(tasks: List[Task]) -> List[Tuple[Task, float, float]]:
    """
    Fallback rule-based scheduling when ML model is unavailable.
    """
    priority_order = {'urgent': 0, 'high': 1, 'medium': 2, 'low': 3}
    
    sorted_tasks = sorted(tasks, key=lambda t: (
        priority_order.get(t.priority.value, 2),
        t.deadline if t.deadline else datetime.max
    ))
    
    result = []
    for task in sorted_tasks:
        estimated_duration = task.estimated_duration or 60.0
        result.append((task, estimated_duration, 0.8))
    
    return result
