import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// Shared interfaces
export interface Name {
  en: string;
  ar?: string;
}

export interface Address {
  en: string;
  ar?: string;
}

// Building Tower (nested)
export interface BuildingTower {
  id: string;
  name: Name;
  totalUnits: number;
  floors: number;
  buildingId: string;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  domainId: string;
  createdAt: string;
  updatedAt: string;
}

// Building Interface
export interface Building {
  id: string;
  name: Name;
  type: 'SOCIETY' | 'HOUSE' | 'APARTMENT' | 'OFFICE' | 'MIXED' | 'VILLA_GROUP' | 'BUILDING' | '';
  totalArea: number | null;
  totalParking: number | null;
  address: Address | null;
  domainId: string;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  buildingTower?: BuildingTower;
}

export interface BuildingListResponse {
  count: number;
  rows: Building[];
}

export interface BuildingResponse {
  id: string;
  name: Name;
  type: 'SOCIETY' | 'HOUSE' | 'APARTMENT' | 'OFFICE' | 'MIXED' | 'VILLA_GROUP' | 'BUILDING';
  totalArea: number | null;
  totalParking: number | null;
  address: Address | null;
  domainId: string;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Buildings (Domain)
export const listDomainBuildings = createAsyncThunk<
  BuildingListResponse,
  {
    domainId?: string;
    limit?: number;
    offset?: number;
    searchKey?: string
  },
  { rejectValue: string }
>('domainBuilding/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingListResponse>>(
      '/domain/building/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch buildings');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Add Building (Domain)
export const addDomainBuilding = createAsyncThunk<
  BuildingResponse,
  {
    name?: Name;
    type: 'SOCIETY' | 'HOUSE' | 'APARTMENT' | 'OFFICE' | 'MIXED' | 'VILLA_GROUP' | 'BUILDING';
    totalArea?: number;
    totalParking?: number;
    address: Address;
  },
  { rejectValue: string }
>('domainBuilding/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingResponse>>(
      '/domain/building/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add building');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Edit Building (Domain)
export const editDomainBuilding = createAsyncThunk<
  BuildingResponse,
  {
    buildingId: string;
    name?: Name;
    type?: 'SOCIETY' | 'HOUSE' | 'APARTMENT' | 'OFFICE' | 'MIXED' | 'VILLA_GROUP' | 'BUILDING';
    totalArea?: number;
    totalParking?: number;
    address?: Address;
  },
  { rejectValue: string }
>('domainBuilding/edit', async (data, { rejectWithValue }) => {
  try {
    const { buildingId, ...payload } = data;
    const response = await api.post<ApiResponse<BuildingResponse>>(
      '/domain/building/edit',
      { buildingId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit building');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Remove Building (Domain)
export const removeDomainBuilding = createAsyncThunk<
  string,
  { buildingId: string },
  { rejectValue: string }
>('domainBuilding/remove', async ({ buildingId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      '/domain/building/remove',
      { buildingId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove building');
    }

    return buildingId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});