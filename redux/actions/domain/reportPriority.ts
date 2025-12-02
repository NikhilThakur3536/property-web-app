import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface ReportPriorityName {
  en: string;
  ar?: string
}

export interface ReportPriority {
  id: string;
  name: ReportPriorityName;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportPriorityListResponse {
  count: number;
  rows: ReportPriority[];
}

export interface ReportPriorityResponse {
  id: string;
  name: ReportPriorityName;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listReportPriorities = createAsyncThunk<
  ReportPriorityListResponse,
  { limit?: number; offset?: number,searchKey?: string },
  { rejectValue: string }
>('reportPriority/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<ReportPriorityListResponse>>(
      'domain/report/priority/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch report priorities');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const addReportPriority = createAsyncThunk<
  ReportPriorityResponse,
  {
    name: ReportPriorityName;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  { rejectValue: string }
>('reportPriority/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<ReportPriorityResponse>>(
      'domain/report/priority/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add report priority');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const editReportPriority = createAsyncThunk<
  ReportPriorityResponse,
  {
    reportPriorityId: string;
    name?: ReportPriorityName;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  { rejectValue: string }
>('reportPriority/edit', async (data, { rejectWithValue }) => {
  try {
    const { reportPriorityId, ...payload } = data;
    const response = await api.post<ApiResponse<ReportPriorityResponse>>(
      'domain/report/priority/edit',
      { reportPriorityId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit report priority');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const removeReportPriority = createAsyncThunk<
  string,
  { reportPriorityId: string },
  { rejectValue: string }
>('reportPriority/remove', async ({ reportPriorityId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/report/priority/remove',
      { reportPriorityId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove report priority');
    }

    return reportPriorityId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});