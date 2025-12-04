import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// ====================== Interfaces ======================

export interface AdvertisementMedia {
  id: string;
  type: string;
  url: string;
  fileSize: number;
  userType: string;
  createdBy: string;
  domainId: string;
  status: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Advertisement {
  id: string;
  buildingId: string;
  title: string;
  description: string;
  mediaId: string;
  priority: number;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  media: AdvertisementMedia;
}

export interface AdvertisementListResponse {
  count: number;
  rows: Advertisement[];
}

export interface CreateAdvertisementPayload {
  buildingId: string;
  mediaId: string;
  priority: number;
  title: string;
  description: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}


export const createAdvertisement = createAsyncThunk<
  Advertisement,
  CreateAdvertisementPayload,
  { rejectValue: string }
>('advertisement/create', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<Advertisement>>(
      '/domain/advertisement/add',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to create advertisement');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const listAdvertisements = createAsyncThunk<
  AdvertisementListResponse,
  {
    limit?: number;
    offset?: number;
    searchKey?: string;
  },
  { rejectValue: string }
>('advertisement/list', async (params = { limit: 20, offset: 0 }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AdvertisementListResponse>>(
      '/domain/advertisement/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch advertisements');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});