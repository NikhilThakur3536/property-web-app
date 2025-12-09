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

export type AdvertisementEntity = 'Payments' | 'HomeServiceBooking' | 'Community';

export interface Advertisement {
  id: string;
  buildingId: string;
  title: string;
  description: string;
  building:{
    name:{
      ar?:string;
      en:string;
    }
  };
  mediaId: string;
  priority: number;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  entityType: AdvertisementEntity;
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
  status?: 'ACTIVE' | 'INACTIVE';
  priority: number;
  title: string;
  description?: string;
  entityType?: AdvertisementEntity;
}

export interface EditAdvertisementPayload {
  advertisementId: string;
  mediaId?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  priority?: number;
  title?: string;
  description?: string;
  buildingId?: string;
  entityType?: AdvertisementEntity;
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
      '/advertisement/add',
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
    buildingId?: string;
    searchKey?:string
  },
  { rejectValue: string }
>('advertisement/list', async (params, { rejectWithValue }) => {
  const param: Record<string, any> = {
      ...(params.limit !== undefined && { limit: params.limit }),
      ...(params.offset !== undefined && { offset: params.offset }),
      ...(params.searchKey?.trim() && { searchKey: params.searchKey.trim() }),
      ...(params.buildingId?.trim() && { buildingId: params.buildingId.trim() }),
    };
  
  try {
    const response = await api.post<ApiResponse<AdvertisementListResponse>>(
      '/advertisement/list',
      param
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

export const editAdvertisement = createAsyncThunk<
  Advertisement,
  EditAdvertisementPayload,
  { rejectValue: string }
>('advertisement/edit', async (payload, { rejectWithValue }) => {
  try {
    const { advertisementId, ...updateData } = payload;

    const response = await api.post<ApiResponse<Advertisement>>(
      '/advertisement/edit',
      {
        advertisementId,
        ...updateData,
      }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to update advertisement');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const removeAdvertisement = createAsyncThunk<
  { advertisementId: string },
  { advertisementId: string },
  { rejectValue: string }
>('advertisement/remove', async ({ advertisementId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{ advertisementId: string }>>(
      '/advertisement/remove',
      { advertisementId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to delete advertisement');
    }

    return { advertisementId };
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});