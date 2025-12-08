import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en?: string;
  ar?: string;
  name?: string;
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

export interface ServiceProvider {
  id: string;
  serviceId: string;
  homeService:{
    title:{
      ar?:string;
      en:string;
    }
  }
  name: Name;
  email: string;
  phone: string;
  mediaId?: string | null;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  media?: Media;
}

export interface ServiceProviderListResponse {
  count: number;
  rows: ServiceProvider[];
}

export interface ServiceProviderResponse {
  id: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  serviceId: string;
  email: string;
  name: Name;
  homeService:{
    title:{
      ar?:string;
      en:string;
    }
  }
  phone: string;
  mediaId?: string | null;
  domainId: string;
  updatedAt: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

//  List Service Providers
export const listServiceProviders = createAsyncThunk<
  ServiceProviderListResponse,
  { serviceId?: string; offset?: number; limit?: number,searchKey?: string },
  { rejectValue: string }
>('serviceProvider/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<ServiceProviderListResponse>>(
      'domain/service/provider/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch service providers');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

//  Add Service Provider 
export const addServiceProvider = createAsyncThunk<
  ServiceProviderResponse,
  {
    serviceId: string;
    email: string;
    name: Name;
    phone?: string;
    mediaId?: string;
  },
  { rejectValue: string }
>('serviceProvider/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<ServiceProviderResponse>>(
      'domain/service/provider/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add service provider');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

//  Edit Service Provider 
export const editServiceProvider = createAsyncThunk<
  ServiceProviderResponse,
  {
    serviceProviderId: string;
    serviceId?: string;
    email?: string;
    name?: Name;
    phone?: string;
    mediaId?: string;
  },
  { rejectValue: string }
>('serviceProvider/edit', async (data, { rejectWithValue }) => {
  try {
    const { serviceProviderId, ...payload } = data;
    const response = await api.post<ApiResponse<ServiceProviderResponse>>(
      'domain/service/provider/edit',
      { serviceProviderId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit service provider');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

//  Remove Service Provider 
export const removeServiceProvider = createAsyncThunk<
  string,
  { serviceProviderId: string },
  { rejectValue: string }
>('serviceProvider/remove', async ({ serviceProviderId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/service/provider/remove',
      { serviceProviderId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove service provider');
    }

    return serviceProviderId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});