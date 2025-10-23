from pydantic import BaseModel, ConfigDict
from typing import Dict


class CompletionRate(BaseModel):
    total_tasks: int
    completed_tasks: int
    completed_on_time: int
    completion_rate: float


class DurationAccuracy(BaseModel):
    total_executions: int
    average_accuracy: float
    average_estimated: float
    average_actual: float


class ProductivityTrend(BaseModel):
    daily_counts: Dict[str, int]
    average_per_day: float


class PriorityDistribution(BaseModel):
    low: int
    medium: int
    high: int
    urgent: int


class ScheduleOptimization(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    
    optimized_tasks: list
    total_predicted_duration: float
    expected_completion_count: int
    model_used: str
