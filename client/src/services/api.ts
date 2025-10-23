import axios from 'axios';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  Task,
  TaskCreate,
  TaskUpdate,
  ScheduleOptimization,
  DailySchedule,
  CompletionRate,
  DurationAccuracy,
  ProductivityTrend,
  PriorityDistribution,
} from '../types';

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const formData = new URLSearchParams();
    formData.append('username', data.username);
    formData.append('password', data.password);
    const response = await api.post<AuthResponse>('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<{ id: number; email: string }> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },
};

export const tasksAPI = {
  getAll: async (params?: { status?: string; priority?: string; page?: number; per_page?: number }) => {
    const response = await api.get<{ tasks: Task[]; total: number; page: number; per_page: number }>(
      '/tasks',
      { params }
    );
    return response.data;
  },

  getById: async (id: number): Promise<Task> => {
    const response = await api.get<Task>(`/tasks/${id}`);
    return response.data;
  },

  create: async (data: TaskCreate): Promise<Task> => {
    const response = await api.post<Task>('/tasks', data);
    return response.data;
  },

  update: async (id: number, data: TaskUpdate): Promise<Task> => {
    const response = await api.patch<Task>(`/tasks/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/tasks/${id}`);
  },

  start: async (id: number) => {
    const response = await api.post(`/tasks/${id}/start`);
    return response.data;
  },

  complete: async (id: number, data: { actual_duration: number; success: boolean }) => {
    const response = await api.post(`/tasks/${id}/complete`, data);
    return response.data;
  },
};

export const scheduleAPI = {
  optimize: async (): Promise<ScheduleOptimization> => {
    const response = await api.get<ScheduleOptimization>('/tasks/schedule/optimize');
    return response.data;
  },

  daily: async (): Promise<DailySchedule> => {
    const response = await api.get<DailySchedule>('/tasks/schedule/daily');
    return response.data;
  },
};

export const analyticsAPI = {
  completionRate: async (): Promise<CompletionRate> => {
    const response = await api.get<CompletionRate>('/analytics/completion-rate');
    return response.data;
  },

  durationAccuracy: async (): Promise<DurationAccuracy> => {
    const response = await api.get<DurationAccuracy>('/analytics/duration-accuracy');
    return response.data;
  },

  productivityTrend: async (): Promise<ProductivityTrend> => {
    const response = await api.get<ProductivityTrend>('/analytics/productivity-trend');
    return response.data;
  },

  priorityDistribution: async (): Promise<PriorityDistribution> => {
    const response = await api.get<PriorityDistribution>('/analytics/priority-distribution');
    return response.data;
  },
};

export default api;
