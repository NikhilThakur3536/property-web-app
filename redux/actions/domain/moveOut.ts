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
export interface MoveOutAttributes {
  id: string;
  userId: string;
  propertyId: string;
  moveOutDate: Date | string;           
  noOfAdults: number;
  user:{
    firstName:{
        en:string,
        ar:string,
    }
    lastName:{
        en:string,
        ar:string,
    }
  }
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
  property:Property
  carType: string;
  carColor: string;
  carPlateNumber: string;
  moveOutStatus: string;                
  status: string;
  isDeleted: boolean;
  domainId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface MoveOutListResponse {
  count: number;
  rows: MoveOutAttributes[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listMoveOuts = createAsyncThunk<
  MoveOutListResponse,
  {
    limit?: number;
    offset?: number;
    searchKey?: string;
    status?: string;
    propertyId?: string;
    buildingId?:string
  },
  { rejectValue: string }
>('moveOut/list', async (params = {}, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<MoveOutListResponse>>(
      '/moveOut/list',   
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch move-out list');
    }
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const updateMoveOut = createAsyncThunk<
  MoveOutAttributes,
  { moveOutId: string; moveOutStatus: string; force?: boolean },
  { rejectValue: string }
>(
  'moveOut/update',
  async ({ moveOutId, moveOutStatus, force }, { rejectWithValue }) => {
    try {
      const response = await api.post<ApiResponse<MoveOutAttributes>>(
        '/moveOut/update',  
        {
          moveOutId,
          moveOutStatus,
          // force overrides INVENTORY.MOVE_OUT_CHECKLIST_PENDING (logged by the backend)
          ...(force ? { force: true } : {}),
        }
      );

      if (!response.data.success || !response.data.data) {
        return rejectWithValue(
          response.data.message || 'Failed to update move-out status'
        );
      }

      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          'Network error while updating move-out'
      );
    }
  }
);