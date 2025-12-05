import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Note {
  ar: string;
  en: string;
}

export interface HomeServiceBooking {
  id: string;
  bookingDate: string | null;
  userId: string;
  propertyId: string;
  buildingId: string;
  homeServiceId: string;
  serviceProviderId: string | null;
  homeServiceProductId: string;
  amount: string;
  stripeSessionId: string | null;
  domainId: string;
  homeServiceStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  eventStatus: 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  note: Note | null;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AmenityBooking {
  id: string;
  amenityId: string;
  amenityDate: string;
  endTime: string;
  propertyId: string;
  stripeSessionId: string | null;
  buildingId: string;
  userId: string;
  amount: string;
  domainId: string;
  amenityStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  status: 'ACTIVE' | 'INACTIVE';
  eventStatus: 'UPCOMING' | 'PREVIOUS';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  totalRevenue: number;
  homeServiceRevenue: number;
  amenityRevenue: number;
  totalProperties: number;
  occupiedProperties: number;
  availableProperties: number;
  totalPendingPayments: number;
  totalReports: number;
  homeServiceBookings: HomeServiceBooking[];
  amenityBookings: AmenityBooking[];
}

export interface DashboardResponse {
  success: boolean;
  data: DashboardData;
  error?:string
}



interface FetchDashboardParams {
  fromDate?: string; 
  toDate?: string;   
}

export const fetchDashboard = createAsyncThunk<
  DashboardData,
  FetchDashboardParams,
  { rejectValue: string }
>('dashboard/fetch', async (params, { rejectWithValue }) => {
  try {
    const { fromDate, toDate } = params;

    const response = await api.get<DashboardResponse>('/domain/dashboard', {
      params: {
        ...(fromDate && { fromDate }),
        ...(toDate && { toDate }),
      },
    });

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.error || 'Failed to fetch dashboard data');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});


interface DashboardState {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  data: null,
  loading: false,
  error: null,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearDashboardError: (state) => {
      state.error = null;
    },
    clearDashboard: (state) => {
      state.data = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action: PayloadAction<DashboardData>) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load dashboard';
      });
  },
});

export const { clearDashboardError, clearDashboard } = dashboardSlice.actions;

export default dashboardSlice.reducer;