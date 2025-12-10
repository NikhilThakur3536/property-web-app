
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';
import { AxiosError } from 'axios';


export interface Name {
  en: string;
  ar?: string;
}

export interface UserCharge {
  id: string;
  homeServiceId: string;
  type: string;
  charge: string;
  tenantId: string;
  buildingId: string;
  propertyId: string;
  domainId: string;
  fromDate: string;
  toDate: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;

  user?: {
    id: string;
    firstName: Name;
    lastName: Name;
    email: string;
    phoneNumber: string;
  };
  property?: {
    id: string;
    name: Name;
    unit: string;
  };
  building?: {
    id: string;
    name: Name;
  };
  homeService?: {
    id: string;
    title: Name;
    price: number;
  };
}

export interface UserChargeListResponse {
  count: number;
  rows: UserCharge[];
}

export interface ImportUserChargeResponse {
  success: true;
  message: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}


interface UserChargeState {
  list: UserCharge[];
  total: number;
  loading: boolean;
  importLoading: boolean;
  error: string | null;
  importSuccessMessage: string | null;
}

const initialState: UserChargeState = {
  list: [],
  total: 0,
  loading: false,
  importLoading: false,
  error: null,
  importSuccessMessage: null,
};


export const importUserCharges = createAsyncThunk<
  ImportUserChargeResponse,
  File,
  { rejectValue: string }
>('userCharge/import', async (file, { rejectWithValue }) => {
  const formData = new FormData();
  formData.append('userCharge', file);

  try {
    const response = await api.post<ApiResponse<ImportUserChargeResponse>>(
      '/import/userCharges',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || response.data.message || 'Import failed');
    }

    return response.data.data;
  } catch (err) {
    const error = err as AxiosError<{ error?: string; message?: string }>;
    return rejectWithValue(
      error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        'Network error'
    );
  }
});

export const listUserCharges = createAsyncThunk<
  UserChargeListResponse,
  { limit?: number; offset?: number },
  { rejectValue: string }
>('userCharge/list', async (params, { rejectWithValue }) => {
  const payload = {
    limit: params.limit,
    offset: params.offset,
  };

  try {
    const response = await api.post<ApiResponse<UserChargeListResponse>>(
      '/userCharge/list',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(
        response.data.message || response.data.error || 'Failed to fetch user charges'
      );
    }

    return response.data.data;

  } catch (err) {
    const error = err as AxiosError<{ error?: string; message?: string }>;
    return rejectWithValue(
      error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        'Network error'
    );
  }
});


const userChargeSlice = createSlice({
  name: 'userCharge',
  initialState,
  reducers: {
    clearImportMessage: (state) => {
      state.importSuccessMessage = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(importUserCharges.pending, (state) => {
        state.importLoading = true;
        state.error = null;
        state.importSuccessMessage = null;
      })
      .addCase(importUserCharges.fulfilled, (state, action) => {
        state.importLoading = false;
        state.importSuccessMessage = action.payload.message;
      })
      .addCase(importUserCharges.rejected, (state, action) => {
        state.importLoading = false;
        state.error = action.payload || 'Import failed';
      });

    builder
      .addCase(listUserCharges.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listUserCharges.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.rows;
        state.total = action.payload.count;
      })
      .addCase(listUserCharges.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load charges';
      });
  },
});

export const { clearImportMessage, clearError } = userChargeSlice.actions;
export default userChargeSlice.reducer;