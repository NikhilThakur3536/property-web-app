import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';
export interface ReportCategoryName {
  en: string;
  ar?: string;   
}

export interface ReportCategory {
  id: string;
  name: ReportCategoryName;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportCategoryListResponse {
  count: number;
  rows: ReportCategory[];
}

export interface ReportCategoryResponse extends ReportCategory {}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}
export const listReportCategories = createAsyncThunk<
  ReportCategoryListResponse,
  { limit?: number; offset?: number,searchKey?: string },
  { rejectValue: string }
>('reportCategory/list', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.post<ApiResponse<ReportCategoryListResponse>>(
      'domain/report/category/list',
      params
    );

    if (!data.success || !data.data) {
      return rejectWithValue(data.message ?? 'Failed to fetch report categories');
    }
    return data.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message ?? err.message ?? 'Network error'
    );
  }
});

export const addReportCategory = createAsyncThunk<
  ReportCategoryResponse,
  { name: ReportCategoryName; status?: 'ACTIVE' | 'INACTIVE' },
  { rejectValue: string }
>('reportCategory/add', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post<ApiResponse<ReportCategoryResponse>>(
      'domain/report/category/add',
      payload
    );

    if (!data.success || !data.data) {
      return rejectWithValue(data.message ?? 'Failed to add report category');
    }
    return data.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message ?? err.message ?? 'Network error'
    );
  }
});

export const editReportCategory = createAsyncThunk<
  ReportCategoryResponse,
  {
    reportCategoryId: string;
    name?: ReportCategoryName;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  { rejectValue: string }
>('reportCategory/edit', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post<ApiResponse<ReportCategoryResponse>>(
      'domain/report/category/edit',
      payload
    );

    if (!data.success || !data.data) {
      return rejectWithValue(data.message ?? 'Failed to edit report category');
    }
    return data.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message ?? err.message ?? 'Network error'
    );
  }
});

export const removeReportCategory = createAsyncThunk<
  string,
  { reportCategoryId: string },
  { rejectValue: string }
>('reportCategory/remove', async ({ reportCategoryId }, { rejectWithValue }) => {
  try {
    const { data } = await api.post<ApiResponse<null>>(
      'domain/report/category/remove',
      { reportCategoryId }
    );

    if (!data.success) {
      return rejectWithValue(data.message ?? 'Failed to remove report category');
    }
    return reportCategoryId;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message ?? err.message ?? 'Network error'
    );
  }
});