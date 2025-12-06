import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  name?: string;
  en?: string;
  ar?: string;
}

export interface Media {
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

export interface HomeServiceProduct {
  id: string;
  propertyId: string;
  title: Name;
  name: Name;
  mediaId?: string | null;
  price: number;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  media?: Media | null;
  homeServiceId:string;
}

export interface HomeServiceProductListResponse {
  count: number;
  rows: HomeServiceProduct[];
}

export interface HomeServiceProductResponse {
  id: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  homeServiceId: string;
  name: Name;
  domainId: string;
  updatedAt: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Home Service Products
export const listHomeServiceProducts = createAsyncThunk<
  HomeServiceProductListResponse,
  { homeServiceId: string; offset: number; limit?: number,searchKey?: string },
  { rejectValue: string }
>('homeServiceProduct/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeServiceProductListResponse>>(
      'domain/home/service/product/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch home service products');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Add Home Service Product
export const addHomeServiceProduct = createAsyncThunk<
  HomeServiceProductResponse,
  {
    homeServiceId: string;
    name: Name;
  },
  { rejectValue: string }
>('homeServiceProduct/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeServiceProductResponse>>(
      'domain/home/service/product/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add home service product');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Edit Home Service Product
export const editHomeServiceProduct = createAsyncThunk<
  HomeServiceProductResponse,
  {
    homeServiceProductId: string;
    homeServiceId?: string;
    name?: Name;
  },
  { rejectValue: string }
>('homeServiceProduct/edit', async (data, { rejectWithValue }) => {
  try {
    const { homeServiceProductId, ...payload } = data;
    const response = await api.post<ApiResponse<HomeServiceProductResponse>>(
      'domain/home/service/product/edit',
      { homeServiceProductId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit home service product');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Delete Home Service Product
export const deleteHomeServiceProduct = createAsyncThunk<
  HomeServiceProductResponse,
  { homeServiceProductId: string },
  { rejectValue: string }
>('homeServiceProduct/delete', async ({ homeServiceProductId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeServiceProductResponse>>(
      'domain/home/service/product/remove',
      { homeServiceProductId }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to delete home service product');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});