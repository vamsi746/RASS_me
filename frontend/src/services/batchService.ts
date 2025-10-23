import axios from 'axios';
import { CourseBatch } from '../types';

// Use localhost for development, production URL as fallback
const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const batchService = {
  /**
   * Get all batches with optional filters
   */
  getAllBatches: async (filters?: {
    course?: string;
    status?: string;
    instructor?: string;
    mode?: string;
    enrollmentOpen?: boolean;
  }) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
    }
    const response = await api.get<{ success: boolean; count: number; data: CourseBatch[] }>(
      `/batches?${params.toString()}`
    );
    return response.data;
  },

  /**
   * Get batches for a specific course
   */
  getCourseBatches: async (courseId: string, activeOnly: boolean = false) => {
    const response = await api.get<{ success: boolean; count: number; data: CourseBatch[] }>(
      `/batches/course/${courseId}?activeOnly=${activeOnly}`
    );
    return response.data;
  },

  /**
   * Get single batch by ID
   */
  getBatchById: async (batchId: string) => {
    const response = await api.get<{ success: boolean; data: CourseBatch }>(
      `/batches/${batchId}`
    );
    return response.data;
  },

  /**
   * Create a new batch (Admin only)
   */
  createBatch: async (batchData: Partial<CourseBatch>) => {
    console.log('Creating batch with URL:', `${API_BASE_URL}/batches`);
    console.log('Batch data:', batchData);
    const response = await api.post<{ success: boolean; message: string; data: CourseBatch }>(
      '/batches',
      batchData
    );
    return response.data;
  },

  /**
   * Update a batch (Admin only)
   */
  updateBatch: async (batchId: string, batchData: Partial<CourseBatch>) => {
    const response = await api.put<{ success: boolean; message: string; data: CourseBatch }>(
      `/batches/${batchId}`,
      batchData
    );
    return response.data;
  },

  /**
   * Delete/Cancel a batch (Admin only)
   */
  deleteBatch: async (batchId: string) => {
    const response = await api.delete<{ success: boolean; message: string }>(
      `/batches/${batchId}`
    );
    return response.data;
  },

  /**
   * Get students enrolled in a batch (Admin/Instructor)
   */
  getBatchStudents: async (batchId: string) => {
    const response = await api.get<{ success: boolean; count: number; data: any[] }>(
      `/batches/${batchId}/students`
    );
    return response.data;
  },

  /**
   * Check batch availability for enrollment
   */
  checkBatchAvailability: async (batchId: string) => {
    const response = await api.post<{
      success: boolean;
      available: boolean;
      seatsRemaining: number;
      reasons?: string[];
      batch: {
        batchName: string;
        startDate: string;
        endDate: string;
        enrollmentEndDate: string;
        maxStudents: number;
        enrolledCount: number;
      };
    }>(`/batches/${batchId}/check-availability`);
    return response.data;
  },
};

export default batchService;
