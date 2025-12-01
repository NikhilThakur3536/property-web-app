import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en: string;
  ar?: string;
}

export interface Description {
  en: string;
  ar?: string;
}

export interface Amenity {
  id: string;
  propertyId: string;
  name: Name;
  description: Description;
  mediaId: string | null;
  domainId: string;
  capacity: number | null;
  price: number;
  status: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface HomeListData {
  totalProperties: { count: number; thisMonth: number };
  totalBuildingManager: number;
  totalUsers: number;
}

export const listHome = createAsyncThunk<
  HomeListData,
  { offset?: number; limit?: number,searchKey?: string },
  { rejectValue: string }
>('home/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeListData>>(
      '/domain/home/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch home data');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});


export interface AmenityListData {
  count: number;
  rows: Amenity[];
}

export const listAmenities = createAsyncThunk<
  AmenityListData,
  { offset?: number; limit?: number },
  { rejectValue: string }
>('home/amenityList', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AmenityListData>>(
      '/domain/home/amenityList',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch amenities');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});


export interface FinanceItem {
  totalRevenue: number;
  revenueThisMonth: number;
  revenuePrevMonth: number;
  revenueChangePercent: string;
}

export interface FinanceListData {
  amenity: FinanceItem;
  homeService: FinanceItem;
}

export const listFinance = createAsyncThunk<
  FinanceListData,
  { offset?: number; limit?: number },
  { rejectValue: string }
>('home/financeList', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<FinanceListData>>(
      '/domain/home/finance/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch finance data');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});