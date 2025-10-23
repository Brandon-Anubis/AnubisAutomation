export interface User {
  id: number;
  email: string;
  created_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export enum TaskStatus {
  pending = 'pending',
  in_progress = 'in_progress',
  completed = 'completed',
  failed = 'failed',
}

export enum TaskPriority {
  low = 'low',
  medium = 'medium',
  high = 'high',
  urgent = 'urgent',
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  estimated_duration?: number;
  deadline?: string;
  user_id: number;
  created_at: string;
  completed_at?: string;
}

export interface TaskCreate {
  title: string;
  description?: string;
  priority: TaskPriority;
  estimated_duration?: number;
  deadline?: string;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  estimated_duration?: number;
  deadline?: string;
  status?: TaskStatus;
}

export interface TaskExecution {
  id: number;
  task_id: number;
  started_at: string;
  completed_at?: string;
  actual_duration?: number;
  success: boolean;
}

export interface OptimizedTask {
  task_id: number;
  title: string;
  priority: TaskPriority;
  predicted_duration: number;
  completion_probability: number;
}

export interface ScheduleOptimization {
  optimized_tasks: OptimizedTask[];
  total_predicted_duration: number;
  expected_completion_count: number;
  model_used: string;
}

export interface DailySchedule {
  user_id: number;
  user_email: string;
  generated_at: string;
  model_used: string;
  tasks: Array<{
    task_id: number;
    title: string;
    priority: string;
    predicted_duration: number;
    completion_probability: number;
    rank: number;
  }>;
}

export interface CompletionRate {
  total_tasks: number;
  completed_tasks: number;
  completed_on_time: number;
  completion_rate: number;
}

export interface DurationAccuracy {
  total_tasks: number;
  tasks_with_estimates: number;
  average_accuracy: number;
  accuracy_details: Array<{
    task_id: number;
    title: string;
    estimated: number;
    actual: number;
    accuracy: number;
  }>;
}

export interface ProductivityTrend {
  trend_data: Array<{
    date: string;
    completed_tasks: number;
    total_duration: number;
  }>;
}

export interface PriorityDistribution {
  low: number;
  medium: number;
  high: number;
  urgent: number;
}
