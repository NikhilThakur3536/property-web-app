import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// === Interfaces ===
export interface PropertyName {
  en: string;
  ar?: string;
}

export interface PropertyLocation {
  en: string;
  ar: string;
}

export interface PropertyType {
  en: string;
  ar?: string;
}

export interface PropertyDocument {
  id: string;
  name: string;
  type: string;
}

export interface PropertyMedia {
  id: string;
  media:{
    type: 'image';
    url: string;
  };
  fileSize: number;
  userType: string;
  createdBy: string;
  domainId: string;
  status: 'ACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyDocumentFull {
  id: string;
  name: string;
  type: string;
  media: PropertyMedia;
}

export interface Name{
  en:string;
  ar?:string;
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

export interface Owner{
  firstName:{
    en:string;
    ar?:string;
  }
  lastName:{
    en:string;
    ar?:string;
  }
}

export interface Property {
  id: string;
  name: PropertyName;
  location: PropertyLocation;
  area: number;
  bedrooms: number;
  parkingLot:string;
  internalArea:number;
  baclconyArea:string;
  floor: number;
  buildingTowerId:string;
  buildingId:string;
  propertyType: PropertyType;
  noOfAdults: number;
  building: Building;
  buildingTower?: BuildingTower;
  ownerId:string;
  owner: Owner;
  tenant:Owner;
  isHandedOver: boolean;
  tenantId?: string;
  propertyMedias:PropertyMedia;
  domainId: string;
  isDeleted: boolean;
  propertyStatus: 'ACTIVE';
  createdAt: string;
  updatedAt: string;
  propertyDocuments?: PropertyDocumentFull[];
}

// === API Response Types ===
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PropertyListData {
  count: number;
  rows: Property[];
}

export type PropertyListResponse = PropertyListData;

// List Properties
export const listProperties = createAsyncThunk<
  PropertyListResponse,
  { limit?: number; offset?: number,searchKey?: string,buildingId?:string, buildingTowerId?:string },
  { rejectValue: string }
>('property/list', async (params, { rejectWithValue }) => {
  const param: Record<string, any> = {
      ...(params.limit !== undefined && { limit: params.limit }),
      ...(params.offset !== undefined && { offset: params.offset }),
      ...(params.searchKey?.trim() && { searchKey: params.searchKey.trim() }),
      ...(params.buildingId?.trim() && { buildingId: params.buildingId.trim() }),
      ...(params.buildingTowerId?.trim() && { buildingTowerId: params.buildingTowerId.trim() }),
    };
  
  try {
    const response = await api.post<ApiResponse<PropertyListResponse>>(
      'domain/property/list',
      param
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to fetch properties');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Add Property
export const addProperty = createAsyncThunk<
  Property,
  {
    name: PropertyName;
    location: PropertyLocation;
    area: number;
    bedrooms: number;
    floor: number;
    noOfAdults: number;
    ownerId: string;
    unit:string;
    isHandedOver: boolean;
    tenantId?: string;
    buildingId: string;
    buildingTowerId?: string;
    documents?: PropertyDocument[];
  },
  { rejectValue: string }
>('property/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<Property>>(
      'domain/property/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to add property');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Edit Property
export const editProperty = createAsyncThunk<
  Property,
  {
    propertyId: string;
    area?: number;
    bedrooms?: number;
    tenantId?: string;
    documents?: PropertyDocument[];
    buildingId: string;
    buildingTowerId?: string;
  },
  { rejectValue: string }
>('property/edit', async (data, { rejectWithValue }) => {
  try {
    const { propertyId, ...payload } = data;
    const response = await api.post<ApiResponse<Property>>(
      'domain/property/edit',
      { propertyId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to edit property');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});

// Remove Property
export const removeProperty = createAsyncThunk<
  string, 
  { propertyId: string },
  { rejectValue: string }
>('property/remove', async ({ propertyId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/property/remove',
      { propertyId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.error || 'Failed to remove property');
    }

    return propertyId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error || error.message || 'Network error');
  }
});