import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en: string;
  ar?: string;
}

export interface Address {
  ar: string;
  en: string;
}

export interface Building {
  id: string;
  name: Name;
  type: string;
  totalArea: number;
  totalParking: number;
  address: Address;
  domainId: string;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface BuildingManagerUser {
  id: string;
  firstName: Name;
  lastName: Name;
  email: string;
  phoneNumber: string;
  homeAddress: Address;
  deliveryAddress: Address;
  otp: string | null;
  apartmentId: string | null;
  buildingId: string | null;
  roleId: string;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BuildingManagerMapping {
  id: string;
  userId: string;
  buildingId: string;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  building: Building;
  user: BuildingManagerUser;
}

export interface BuildingManagerMappingListResponse {
  count: number;
  rows: BuildingManagerMapping[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}


// LIST
export const listBuildingManagerMappings = createAsyncThunk<
  BuildingManagerMappingListResponse,
  { searchKey?: string; offset?: number; limit?: number },
  { rejectValue: string }
>('buildingManagerMapping/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingManagerMappingListResponse>>(
      '/domain/buildingManagerMapping/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to fetch mappings');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.error || 'Network error');
  }
});

// ADD
export const addBuildingManagerMapping = createAsyncThunk<
  BuildingManagerMapping, 
  { userId: string; buildingId: string },
  { rejectValue: string }
>('buildingManagerMapping/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingManagerMapping>>(
      '/domain/buildingManagerMapping/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to add mapping');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error || 'Network error');
  }
});

// EDIT
export const editBuildingManagerMapping = createAsyncThunk<
  BuildingManagerMapping, 
  { buildingManagerMappingId: string; userId: string; buildingId: string },
  { rejectValue: string }
>('buildingManagerMapping/edit', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingManagerMapping>>(
      '/domain/buildingManagerMapping/edit',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to edit mapping');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// REMOVE
export const removeBuildingManagerMapping = createAsyncThunk<
  string,
  { buildingManagerMappingId: string },
  { rejectValue: string }
>('buildingManagerMapping/remove', async ({ buildingManagerMappingId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      '/domain/buildingManagerMapping/remove',
      { buildingManagerMappingId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.error || 'Failed to remove mapping');
    }

    return buildingManagerMappingId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});