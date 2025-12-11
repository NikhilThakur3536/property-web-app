import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';


export interface ServiceProviderDepartment {
  id: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  name: {
    en: string;
    ar?: string;
  };
  code: string;
  domainId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentListResponse {
  count: number;
  rows: ServiceProviderDepartment[];
}

export interface ListDepartmentsPayload {
  limit?: number;
  offset?: number;
  searchKey?:string;
}

export interface AddDepartmentPayload {
  name: {
    en: string;
    ar?: string;
  };
  code: string;
}

export interface EditDepartmentPayload {
  serviceProviderDepartmentId: string;
  name?: {
    en?: string;
    ar?: string;
  };
  code?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface RemoveDepartmentPayload {
  serviceProviderDepartmentId: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
}


export const listServiceProviderDepartments = createAsyncThunk<
  DepartmentListResponse,
  ListDepartmentsPayload,
  { rejectValue: string}
>('serviceProviderDepartment/list', async (params = { limit: 10, offset: 0 }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<DepartmentListResponse>>(
      '/serviceProviderDepartment/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch departments');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const addServiceProviderDepartment = createAsyncThunk<
  ServiceProviderDepartment,
  AddDepartmentPayload,
  { rejectValue: string }
>('serviceProviderDepartment/add', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<ServiceProviderDepartment>>(
      '/serviceProviderDepartment/add',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to create department');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const editServiceProviderDepartment = createAsyncThunk<
  number[], 
  EditDepartmentPayload,
  { rejectValue: string }
>('serviceProviderDepartment/edit', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<number[]>>(
      '/serviceProviderDepartment/edit',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to update department');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const removeServiceProviderDepartment = createAsyncThunk<
  void,
  RemoveDepartmentPayload,
  { rejectValue: string }
>('serviceProviderDepartment/remove', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.delete<ApiResponse<void>>(
      '/serviceProviderDepartment/remove',
      { data: payload }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to delete department');
    }

    return;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});