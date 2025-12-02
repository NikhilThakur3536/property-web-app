import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en: string;
  ar?: string;
}

export interface VisitPurpose {
  id: string;
  name: Name;
  autoApproval: boolean;
  createdAt: string;
  updatedAt: string;
  domainId?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  isDeleted?: boolean;
}

export interface VisitPurposeListResponse {
  count: number;
  rows: VisitPurpose[];
}

export interface VisitPurposeResponse {
  id: string;
  name: Name;
  autoApproval: boolean;
  createdAt: string;
  updatedAt: string;
  domainId?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  isDeleted?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Visit Purposes
export const listVisitPurposes = createAsyncThunk<
  VisitPurposeListResponse,
  { limit?: number; offset?: number,searchKey?: string },
  { rejectValue: string }
>('visitPurpose/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<VisitPurposeListResponse>>(
      'domain/visit/purpose/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch visit purposes');
    }

    return response.data.data; 
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Add Visit Purpose
export const addVisitPurpose = createAsyncThunk<
  VisitPurposeResponse,
  { name: Name; autoApproval?: boolean },
  { rejectValue: string }
>('visitPurpose/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<VisitPurposeResponse>>(
      'domain/visit/purpose/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add visit purpose');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Edit Visit Purpose
export const editVisitPurpose = createAsyncThunk<
  VisitPurposeResponse,
  {
    visitPurposeId: string;
    name?: Partial<Name>;
    autoApproval?: boolean;
  },
  { rejectValue: string }
>('visitPurpose/edit', async (data, { rejectWithValue }) => {
  try {
    const { visitPurposeId, ...payload } = data;
    const response = await api.post<ApiResponse<VisitPurposeResponse>>(
      'domain/visit/purpose/edit',
      { visitPurposeId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit visit purpose');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Remove Visit Purpose
export const removeVisitPurpose = createAsyncThunk<
  string,
  { visitPurposeId: string },
  { rejectValue: string }
>('visitPurpose/remove', async ({ visitPurposeId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/visit/purpose/remove',
      { visitPurposeId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove visit purpose');
    }

    return visitPurposeId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});