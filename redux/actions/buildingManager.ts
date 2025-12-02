import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// Types
export interface MultilingualText {
  en: string;
  ar: string;
}

export interface Address {
  city: string;
  street?: string;
}

export interface BuildingManager {
  id: string;
  firstName: MultilingualText;
  lastName: MultilingualText;
  email: string;
  phoneNumber: string;
  homeAddress: Address;
  deliveryAddress: Address;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface BuildingManagerListResponse {
  count: number;
  rows: BuildingManager[];
}

export interface ListBuildingManagersPayload {
  limit?: number;
  offset?: number;
  searchKey?:string;
}

export interface AddBuildingManagerPayload {
  firstName: MultilingualText;
  lastName: MultilingualText;
  email: string;
  phoneNumber: string;
  homeAddress: Address;
  deliveryAddress: Address;
  password: string;
}

export interface EditBuildingManagerPayload {
  buildingManagerId: string;
  firstName?: Partial<MultilingualText>;
  lastName?: Partial<MultilingualText>;
  email?: string;
  phoneNumber?: string;
  homeAddress?: Partial<Address>;
  deliveryAddress?: Partial<Address>;
  password?: string;
}

export interface RemoveBuildingManagerPayload {
  buildingManagerId: string;
}

// List Building Managers
export const listBuildingManagers = createAsyncThunk(
  'buildingManager/list',
  async (payload: ListBuildingManagersPayload = {}, { rejectWithValue }) => {
    try {
      const response = await api.post('/domain/buildingManager/list', payload);
      return response.data.data as BuildingManagerListResponse;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch building managers');
    }
  }
);

// Add Building Manager
export const addBuildingManager = createAsyncThunk(
  'buildingManager/add',
  async (payload: AddBuildingManagerPayload, { rejectWithValue }) => {
    try {
      const response = await api.post('/domain/buildingManager/add', payload);
      return response.data.data as BuildingManager;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to add building manager');
    }
  }
);

// Edit Building Manager
export const editBuildingManager = createAsyncThunk(
  'buildingManager/edit',
  async (payload: EditBuildingManagerPayload, { rejectWithValue }) => {
    try {
      const response = await api.post('/domain/buildingManager/edit', payload);
      return response.data.data as BuildingManager;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to edit building manager');
    }
  }
);

// Remove Building Manager
export const removeBuildingManager = createAsyncThunk(
  'buildingManager/remove',
  async (payload: RemoveBuildingManagerPayload, { rejectWithValue }) => {
    try {
      await api.post('/domain/buildingManager/remove', payload);
      return payload.buildingManagerId;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to remove building manager');
    }
  }
);