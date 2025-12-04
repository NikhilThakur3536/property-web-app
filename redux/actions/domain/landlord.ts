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

export interface Landlord {
  id: string;
  firstName: Name;
  lastName: Name;
  email: string;
  phoneNumber: string;
  homeAddress: Address;
  deliveryAddress: Address;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface LandlordListResponse {
  count: number;
  rows: Landlord[];
}

export interface LandlordResponse {
  id: string;
  firstName: Name;
  lastName: Name;
  email: string;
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
 error?: string;
}

// List Landlords
export const listLandlords = createAsyncThunk<
  LandlordListResponse,
  { limit?: number; offset?: number,searchKey?: string, buildingId?:string, buildingTowerId?:string },
  { rejectValue: string }
>('landlord/list', async (params, { rejectWithValue }) => {
  const param: Record<string, any> = {
      ...(params.limit !== undefined && { limit: params.limit }),
      ...(params.offset !== undefined && { offset: params.offset }),
      ...(params.searchKey?.trim() && { searchKey: params.searchKey.trim() }),
      ...(params.buildingId?.trim() && { buildingId: params.buildingId.trim() }),
      ...(params.buildingTowerId?.trim() && { buildingTowerId: params.buildingTowerId.trim() }),
    };
  try {
    const response = await api.post<ApiResponse<LandlordListResponse>>(
      'domain/landlord/list',
      param
    );
    
    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to fetch landlords');
    }
    
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Add Landlord
export const addLandlord = createAsyncThunk<
  LandlordResponse,
  {
    firstName: Name;
    lastName: Name;
    email: string;
    phoneNumber: string;
    homeAddress: Address;
    deliveryAddress: Address;
  },
  { rejectValue: string }
>('landlord/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<LandlordResponse>>(
      'domain/landlord/add',
      data
    );
    
    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to add landlord');
    }
    
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Edit Landlord
export const editLandlord = createAsyncThunk<
  LandlordResponse,
  {
    landLordId: string;
    firstName?: Name;
    lastName?: Name;
    email?: string;
    phoneNumber?: string;
    homeAddress?: Partial<Address>;
    deliveryAddress?: Partial<Address>;
    password?: string;
  },
  { rejectValue: string }
>('landlord/edit', async (data, { rejectWithValue }) => {
  try {
    const { landLordId, ...payload } = data;
    const response = await api.post<ApiResponse<LandlordResponse>>(
      'domain/landlord/edit',
      { landLordId, ...payload }
    );
    
    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to edit landlord');
    }
    
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Remove Landlord
export const removeLandlord = createAsyncThunk<
  string,
  { landLordId: string },
  { rejectValue: string }
>('landlord/remove', async ({ landLordId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/landlord/remove',
      { landLordId }
    );
    
    if (!response.data.success) {
      return rejectWithValue(response.data.error || 'Failed to remove landlord');
    }
    
    return landLordId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Connect Property
export const connectPropertyToLandlord = createAsyncThunk<
  string,
  { userId: string; propertyId: string },
  { rejectValue: string }
>('landlord/connectProperty', async ({ userId, propertyId }, { rejectWithValue }) => {
  try {
    const response = await api.post<{ error: string }>(
      'domain/landlord/property/connect',
      { userId, propertyId }
    );
    
    return response.data.error;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});