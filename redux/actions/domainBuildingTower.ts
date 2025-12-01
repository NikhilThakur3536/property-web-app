import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// Shared interfaces
export interface Name {
  en: string;
  ar?: string;
}

// Building Tower Interfaces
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

export interface BuildingTowerListResponse {
  count: number;
  rows: BuildingTower[];
}

export interface BuildingTowerResponse {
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

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Building Towers (Domain)
export const listDomainBuildingTowers = createAsyncThunk<
  BuildingTowerListResponse,
  {
    domainId?: string;
    buildingId?: string;
    limit?: number;
    offset?: number;
    searchKey?: string
  },
  { rejectValue: string }
>('domainBuildingTower/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingTowerListResponse>>(
      '/domain/buildingTower/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch building towers');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Add Building Tower (Domain)
export const addDomainBuildingTower = createAsyncThunk<
  BuildingTowerResponse,
  {
    name: Name;
    totalUnits: number;
    floors: number;
    buildingId: string;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  { rejectValue: string }
>('domainBuildingTower/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingTowerResponse>>(
      '/domain/buildingTower/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add building tower');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Edit Building Tower (Domain)
export const editDomainBuildingTower = createAsyncThunk<
  BuildingTowerResponse,
  {
    buildingTowerId: string;
    name?: Name;
    totalUnits?: number;
    floors?: number;
    buildingId?: string;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  { rejectValue: string }
>('domainBuildingTower/edit', async (data, { rejectWithValue }) => {
  try {
    const { buildingTowerId, ...payload } = data;
    const response = await api.post<ApiResponse<BuildingTowerResponse>>(
      '/domain/buildingTower/edit',
      { buildingTowerId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit building tower');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Remove Building Tower (Domain)
export const removeDomainBuildingTower = createAsyncThunk<
  string,
  { buildingTowerId: string },
  { rejectValue: string }
>('domainBuildingTower/remove', async ({ buildingTowerId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      '/domain/buildingTower/remove',
      { buildingTowerId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove building tower');
    }

    return buildingTowerId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});