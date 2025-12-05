import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';


export interface Name {
  en?: string;
  ar?:string;
}

export interface Media {
  id: string;
  url: string;
  type: string;
  fileSize?: number;
  userType?: string;
  createdBy?: string;
  domainId?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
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

export interface Amenity {
  id: string;
  buildingId: string;
  building:Building;
  buildingTower:BuildingTower;
  name: Name;
  description: Name | null;
  mediaId: string | null;
  capacity: number;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  media:Media;
}

export interface AmenityListResponse {
  count: number;
  rows: Amenity[];
}

// Reuse Amenity as response type
export type AmenityResponse = Amenity;

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// List Amenities
export const listAmenities = createAsyncThunk<
  AmenityListResponse,
  { limit?: number; offset?: number,searchKey?: string, buildingId?:string },
  { rejectValue: string }
>('amenity/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AmenityListResponse>>(
      'domain/amenity/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to fetch amenities');
    }
    
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Add Amenity
export const addAmenity = createAsyncThunk<
  Amenity,
  {
    propertyId: string;
    name: Name;
    capacity: number;
    price: number;
    description?: Name;
    mediaId?: string;
  },
  { rejectValue: string }
>('amenity/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<Amenity>>(
      'domain/amenity/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to add amenity');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Edit Amenity
export const editAmenity = createAsyncThunk<
  Amenity,
  {
    amenityId: string;
    name?: Name;
    description?: Name;
    mediaId?: string | null;
    capacity?: number;
    price?: number;
  },
  { rejectValue: string }
>('amenity/edit', async (data, { rejectWithValue }) => {
  try {
    const { amenityId, ...payload } = data;
    const response = await api.post<ApiResponse<Amenity>>(
      'domain/amenity/edit',
      { amenityId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to edit amenity');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Remove Amenity
export const removeAmenity = createAsyncThunk<
  string,
  { amenityId: string },
  { rejectValue: string }
>('amenity/remove', async ({ amenityId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/amenity/remove',
      { amenityId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.error || 'Failed to remove amenity');
    }

    return amenityId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});