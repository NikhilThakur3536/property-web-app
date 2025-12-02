import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// === COMMON TYPES ===
export interface Name {
  en: string;
  ar?: string;
}

export interface Address {
  en: string;
  ar?: string;
}

export interface PropertyType {
  en: string;
  ar?: string;
}

export interface BuildingTower {
  id: string;
  name: Name;
  totalUnits: number;
  floors: number;
}

export interface Media {
  id: string;
  type: string;
  url: string;
}

export interface Description {
  en?: string;
  ar?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface ListParams {
  domainId?: string;
  offset?: number;
  limit?: number;
  searchKey?:string
}

export interface Amenity {
  id: string;
  propertyId: string;
  name: Name;
  description: Description;
  mediaId?: string;
  domainId: string;
  capacity?: number | null;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AmenityListResponse {
  count: number;
  rows: Amenity[];
}

export const listAmenities = createAsyncThunk<
  AmenityListResponse,
  ListParams,
  { rejectValue: string }
>('domain/listAmenities', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AmenityListResponse>>(
      '/domain/home/amenity/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch amenities');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export interface RevenueSummary {
  totalRevenue: number;
  revenueThisMonth: number;
  revenuePrevMonth: number;
  revenueChangePercent: string;
}

export interface FinanceSummaryResponse {
  amenity: RevenueSummary;
  homeService: RevenueSummary;
}

export const getFinanceSummary = createAsyncThunk<
  FinanceSummaryResponse,
  ListParams,
  { rejectValue: string }
>('domain/getFinanceSummary', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<FinanceSummaryResponse>>(
      '/domain/home/finance/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch finance summary');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export interface TotalProperties {
  count: number;
  thisMonth: number;
}

export interface HomeSummaryResponse {
  totalProperties: TotalProperties;
  totalAmenities: TotalProperties;
  totalHomeServices:TotalProperties;
  totalBuildings:TotalProperties;
  totalBuildingTowers:TotalProperties
  totalBuildingManager: number;
  totalUsers: number;
}

export const getHomeSummary = createAsyncThunk<
  HomeSummaryResponse,
  ListParams,
  { rejectValue: string }
>('domain/getHomeSummary', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<HomeSummaryResponse>>(
      '/domain/home/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch home summary');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export interface Property {
  id: string;
  propertyId: string;
  name: Name;
  location: Address;
  buildingTower: BuildingTower;
  area: number;
  bedrooms: number;
  floor: number;
  propertyType: PropertyType;
  description: Description;
  mediaId?: string;
  domainId: string;
  capacity?: number | null;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyListResponse {
  count: number;
  rows: Property[];
}

export const listProperties = createAsyncThunk<
  PropertyListResponse,
  ListParams,
  { rejectValue: string }
>('domain/listProperties', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<PropertyListResponse>>(
      '/domain/home/property/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch properties');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export interface Building {
  id: string;
  totalArea: number;
  totalParking: number;
  address: Name;
  type: string;
  buildingTower: BuildingTower;
  propertyId: string;
  name: Name;
  description: Description;
  mediaId?: string;
  domainId: string;
  capacity?: number | null;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BuildingListResponse {
  count: number;
  rows: Building[];
}

/* FIXED BLOCK */
export const listBuildings = createAsyncThunk<
  BuildingListResponse,
  ListParams,
  { rejectValue: string }
>('domain/listBuildings', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BuildingListResponse>>(
      '/domain/home/building/list',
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

export interface Service {
  id: string;
  propertyId: string;
  buildingId: string;
  title: Name;
  description: Description;
  media?: Media;
  domainId: string;
  capacity?: number | null;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceListResponse {
  count: number;
  rows: Service[];
}

export const listServices = createAsyncThunk<
  ServiceListResponse,
  ListParams,
  { rejectValue: string }
>('domain/listServices', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<ServiceListResponse>>(
      '/domain/home/service/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch services');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export interface Tenant {
  id: string;
  propertyId: string;
  buildingId:string,
  firstName: Name;
  lastName: Name;
  email: string;
  phoneNumber: string;
  deliveryAddress: Name;
  description: Description;
  mediaId?: string;
  domainId: string;
  capacity?: number | null;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  homeAddress: Address;
}

export interface TenantListResponse {
  count: number;
  rows: Tenant[];
}

export const listTenants = createAsyncThunk<
  TenantListResponse,
  ListParams,
  { rejectValue: string }
>('domain/listTenants', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<TenantListResponse>>(
      '/domain/home/tenant/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch tenants');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export interface Landlord {
  id: string;
  propertyId: string;
  buildingId: string;
  firstName: Name;
  lastName: Name;
  email: string;
  phoneNumber: string;
  homeAddress: Name;
  deliveryAddress: Name;
  description: Description;
  mediaId?: string;
  domainId: string;
  capacity?: number | null;
  price: number;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LandlordListResponse {
  count: number;
  rows: Landlord[];
}

export const listLandlords = createAsyncThunk<
  LandlordListResponse,
  ListParams,
  { rejectValue: string }
>('domain/listLandlords', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<LandlordListResponse>>(
      '/domain/home/landlord/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch landlords');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});