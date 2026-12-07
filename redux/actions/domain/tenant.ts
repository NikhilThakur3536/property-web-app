import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en: string;
  ar?: string;
}

export interface Address {
  city: string;
  area?: string;
  street?: string;
}

export interface Tenant {
  id: string;
  firstName: Name;
  lastName: Name;
  buildingId:string,
  email: string;
  phoneNumber: string;
  homeAddress: Address;
  deliveryAddress: Address;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface TenantListResponse {
  count: number;
  rows: Tenant[];
}

export interface TenantResponse {
  id: string;
  firstName: Name;
  lastName: Name;
  email: string;
  buildingId: string;
  phoneNumber: string;
  homeAddress: Address;
  deliveryAddress: Address;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listTenants = createAsyncThunk<
  TenantListResponse,
  { limit?: number; offset?: number,searchKey?: string, buildingId?:string, buildingTowerId?:string },
  { rejectValue: string }
>('tenant/list', async (params, { rejectWithValue }) => {
  const param: Record<string, any> = {
      ...(params.limit !== undefined && { limit: params.limit }),
      ...(params.offset !== undefined && { offset: params.offset }),
      ...(params.searchKey?.trim() && { searchKey: params.searchKey.trim() }),
      ...(params.buildingId?.trim() && { buildingId: params.buildingId.trim() }),
      ...(params.buildingTowerId?.trim() && { buildingTowerId: params.buildingTowerId.trim() }),
    };
  try {
    const response = await api.post<ApiResponse<TenantListResponse>>(
      '/tenant/list',
      param
    );
    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch tenants');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const addTenant = createAsyncThunk<
  TenantResponse,
  {
    firstName: Name;
    lastName: Name;
    email: string;
    phoneNumber: string;
    homeAddress: Address;
    deliveryAddress: Address;
    buildingId:string;
    buildingTowerId:string;
  },
  { rejectValue: string }
>('tenant/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<TenantResponse>>(
      '/tenant/add',
      data
    );
    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add tenant');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const editTenant = createAsyncThunk<
  TenantResponse,
  {
    tenantId: string;
    firstName?: Name;
    lastName?: Name;
    email?: string;
    phoneNumber?: string;
    homeAddress?: Partial<Address>;
    deliveryAddress?: Partial<Address>;
    password?: string;
  },
  { rejectValue: string }
>('tenant/edit', async (data, { rejectWithValue }) => {
  try {
    const { tenantId, ...payload } = data;
    const response = await api.post<ApiResponse<TenantResponse>>(
      '/tenant/edit',
      { tenantId, ...payload }
    );
    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit tenant');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const removeTenant = createAsyncThunk<
  string,
  { tenantId: string },
  { rejectValue: string }
>('tenant/remove', async ({ tenantId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      '/tenant/remove',
      { tenantId }
    );
    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove tenant');
    }
    return tenantId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const connectPropertyToTenant = createAsyncThunk<
  string,
  { userId: string; propertyId: string },
  { rejectValue: string }
>('tenant/connectProperty', async ({ userId, propertyId }, { rejectWithValue }) => {
  try {
    const response = await api.post<{ message: string }>(
      '/tenant/property/connect',
      { userId, propertyId }
    );
    return response.data.message;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

export const disconnectPropertyFromTenant = createAsyncThunk<
  { message: string; rentAgreementActive: boolean },
  { userId: string; propertyId: string },
  { rejectValue: string }
>('tenant/disconnectProperty', async ({ userId, propertyId }, { rejectWithValue }) => {
  try {
    const response = await api.post<{ message: string; warning?: string; rentAgreementActive?: boolean; data?: { warning?: string; rentAgreementActive?: boolean } }>(
      '/tenant/property/disconnect',
      { userId, propertyId }
    );
    const d = response.data;
    // the unit still has an ACTIVE / ON_HOLD rent agreement (the disconnect happens anyway)
    const rentAgreementActive = !!(d.rentAgreementActive || d.data?.rentAgreementActive || d.warning === 'RENT_AGREEMENT_ACTIVE' || d.data?.warning === 'RENT_AGREEMENT_ACTIVE');
    return { message: d.message, rentAgreementActive };
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});