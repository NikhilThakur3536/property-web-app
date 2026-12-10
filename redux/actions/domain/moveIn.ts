import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Property{
        id:string ;
        name: {
            ar:string,
            en: string,
        },
        location: {
            ar: string,
            en: string, 
        },
        buildingTower:{
            id:string,
            name:{
                ar:string,
                en:string,
            }
        },
        owner: {
            id:string,
            firstName:{
                en:string,
                ar:string;
            }
            lastName:{
                en:string,
                ar:string;
            }
        },
        createdAt: string,
        updatedAt: string,
}

interface Car {
  carType: string;
  carColor: string;
  carPlateNumber: string;
}

interface Pet {
  petType: string;
  microChipNumber: string;
  petMediaId: string | null;
  vaccineMediaId: string | null;
}

export interface MoveInAttributes {
  id: string;
  userId: string;
  user:{
    firstName:{
        en:string,
        ar:string,
    }
    lastName:{
        en:string,
        ar:string,
    }
  };
  cars:Car[];
  pets:Pet[];
  propertyId: string;
  moveInDate: Date | string;
  noOfAdults: number;
  noOfChildren: number;
  petType: string;
  petMediaId: string;
  vaccineMediaId: string;
  paymentProofId: string;
  contractId: string;
  emId: string;
  noOfPets: number;
  microChipNumber: string | null;
  email: string;
  phoneNumber: string;
  carType: string;
  carColor: string;
  carPlateNumber: string;
  moveInStatus: string;
  status: string;
  isDeleted: boolean;
  domainId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// API Response Interfaces
export interface MoveInListResponse {
  count: number;
  rows: MoveInAttributes[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listMoveIns = createAsyncThunk<
  MoveInListResponse,
  {
    limit?: number;
    offset?: number;
    searchKey?: string;
    status?: string;
    propertyId?: string;
    buildingId?: string;
  },
  { rejectValue: string }
>('moveIn/list', async (params = {}, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<MoveInListResponse>>(
      '/moveIn/list',
      params 
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch move-in list');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const updateMoveIn = createAsyncThunk<
  MoveInAttributes, 
  { moveInId: string; moveInStatus: string },
  { rejectValue: string }
>(
  'moveIn/update',
  async ({ moveInId, moveInStatus }, { rejectWithValue }) => {
    try {
      const response = await api.post<ApiResponse<MoveInAttributes>>(
        '/moveIn/update',
        {
          moveInId,
          moveInStatus,
        }
      );

      if (!response.data.success || !response.data.data) {
        return rejectWithValue(
          response.data.message || 'Failed to update move-in status'
        );
      }

      return response.data.data; 
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Network error while updating move-in'
      );
    }
  }
);