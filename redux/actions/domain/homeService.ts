import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en: string;
  ar?:string
}

export interface Media {
  id: string;
  type: 'image' | 'video';
  url: string;
  fileSize: number;
  userType: string;
  createdBy: string;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Property{
  name:{
    ar?:string;
    en:string;
  }
}

export interface HomeService {
  id: string;
  building: Property;
  buildingTower:BuildingTower;
  departmentId:string;
  title: Name;
  name: Name;
  mediaId: string | null;
  price: number;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  media: Media | null;

}

export interface HomeServiceListResponse {
  count: number;
  rows: HomeService[];
}

export interface Building{
  id: string;
  name: Name;
  totalUnits: number;
  floors: number;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  domainId: string;
  createdAt: string;
  updatedAt: string;
}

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

export interface HomeServiceResponse {
  id: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  departmentId:string;
  buildingId: string;
  buildingTower:BuildingTower;
  building:Building;
  title: Name;
  name: Name;
  price: number;
  mediaId: string | null;
  domainId: string;
  updatedAt: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Home Services
export const listHomeServices = createAsyncThunk<
  HomeServiceListResponse,
  { buildingId?: string; offset?: number; limit?: number,searchKey?: string },
  { rejectValue: string }
>('homeService/list', async (params, { rejectWithValue }) => {
  try {
    const { buildingId, offset = 0, limit = 20 } = params;
    const response = await api.post<ApiResponse<HomeServiceListResponse>>(
      '/home/service/list',
      { buildingId, offset, limit }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch home services');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Add Home Service
export const addHomeService = createAsyncThunk<
  HomeServiceResponse,
  {
    buildingId:string;
    title: Name;
    mediaId?: string;
  },
  { rejectValue: string }
>('homeService/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeServiceResponse>>(
      '/home/service/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add home service');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Edit Home Service
export const editHomeService = createAsyncThunk<
  HomeServiceResponse,
  {
    homeServiceId: string;
    propertyId?: string;
    title: Name;
    mediaId?: string;
  },
  { rejectValue: string }
>('homeService/edit', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeServiceResponse>>(
      '/home/service/edit',
      data
  );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit home service');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Remove Home Service
export const removeHomeService = createAsyncThunk<
  string,
  { homeServiceId: string },
  { rejectValue: string }
>('homeService/remove', async ({ homeServiceId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      '/home/service/remove',
      { homeServiceId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove home service');
    }

    return homeServiceId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});