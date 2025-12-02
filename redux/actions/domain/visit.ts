import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  ar?: string;
  en?: string;
  name?: string;
}

export interface Details{
  id:string;
  name:{
    en:string;
    ar:string;
  }
}

export interface Visit {
  id: string;
  property: Details;
  userId: string;
  visiterName: Name;
  visitorMobileNumber: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  visitPurpose: Details;
  date: string;
  noOfAccompanyingPersons: number;
  note: string;
  domainId: string;
  eventStatus: 'UPCOMING' | 'ONGOING' | 'PREVIOUS';
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  building:Building;
  buildingTower:BuildingTower;
}

export interface VisitListResponse {
  count: number;
  rows: Visit[];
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

export interface VisitResponse {
  id: string;
  propertyId: string;
  userId: string;
  visiterName: Name;
  visitorMobileNumber: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  visitPurposeId: string;
  date: string;
  noOfAccompanyingPersons: number;
  note: string;
  domainId: string;
  eventStatus: 'UPCOMING' | 'ONGOING' | 'PREVIOUS';
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  buildingId:string;
  building:Building;
  buildingTower:BuildingTower;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listVisits = createAsyncThunk<
  VisitListResponse,
  {
    // propertyId: string;
    offset?: number;
    limit?: number;
    searchKey?:string;
  },
  { rejectValue: string }
>('visit/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<VisitListResponse>>(
      'domain/visit/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch visits');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

export const editVisitStatus = createAsyncThunk<
  VisitResponse,
  {
    visitId: string;
    approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  },
  { rejectValue: string }
>('visit/edit', async ({ visitId, approvalStatus }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<VisitResponse>>(
      'domain/visit/edit',
      { visitId, approvalStatus }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to update visit status');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});