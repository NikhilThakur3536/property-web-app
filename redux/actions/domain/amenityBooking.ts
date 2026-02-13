import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface AmenitySlot {
  id: string;
  status: string;
  isDeleted: boolean;
  amenityId: string;
  date: string; 
  startTime: string; 
  endTime: string; 
  domainId: string;
  updatedAt: string;
  createdAt: string;
}

export interface BookedAmenityBooking {
  id: string;
  amenitySlotId: string;
  amenityId: string;
  bookingId: string;
  userId: string;
  domainId: string;
  status: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    firstName: { ar?: string; en?: string };
    lastName: { ar?: string; en?: string };
    email: string;
    phoneNumber: string;
  };
}

export interface BookedAmenitySlotsResponse {
  count: number;
  rows: BookedAmenityBooking[];
}

export interface FixedSlotsResponse {
  count: number;
  rows: AmenitySlot[];
}

export interface AvailableSlotsResponse {
  date: string;
  slots: AmenitySlot[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const getAmenityFixedSlots = createAsyncThunk<
  FixedSlotsResponse,
  {
    amenityId: string;
    limit?: number;
    offset?: number;
  },
  { rejectValue: string }
>('amenity/fixedSlots', async ({ amenityId, limit = 20, offset = 0 }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<FixedSlotsResponse>>(
      '/amenity/fixedSlots',
      { amenityId, limit, offset }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch fixed slots');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const getBookedAmenitySlots = createAsyncThunk<
  BookedAmenitySlotsResponse,
  {
    amenityId: string;
    date: string;
  },
  { rejectValue: string }
>('amenity/bookedSlots', async ({ amenityId, date }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BookedAmenitySlotsResponse>>(
      '/amenity/slot/booked',
      { amenityId, date }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch booked slots');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const getAvailableAmenitySlots = createAsyncThunk<
  AvailableSlotsResponse | AmenitySlot[],
  {
    amenityId: string;
    date: string;
  },
  { rejectValue: string }
>('amenity/availableSlots', async ({ amenityId, date }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AvailableSlotsResponse | AmenitySlot[]>>(
      '/amenity/slot/available',
      { amenityId, date }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch available slots');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const addAmenitySlot = createAsyncThunk<
  AmenitySlot,
  {
    amenityId: string;
    date: string; 
    startTime: string;
    endTime: string; 
  },
  { rejectValue: string }
>('amenitySlot/add', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AmenitySlot>>(
      '/amenity/slot/add',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add amenity slot');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const listAmenitySlots = createAsyncThunk<
  FixedSlotsResponse,
  {
    amenityId: string;
    date?: string;
    limit?: number;
    offset?: number;
  },
  { rejectValue: string }
>('amenitySlot/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<FixedSlotsResponse>>(
      '/amenity/slot/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch amenity slots');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const removeAmenitySlot = createAsyncThunk<
  { success: true },
  { amenitySlotId: string },
  { rejectValue: string }
>('amenitySlot/remove', async ({ amenitySlotId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{ success: true }>>(
      '/amenity/slot/remove',
      { amenitySlotId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove amenity slot');
    }

    return { success: true };
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const editAmenitySlot = createAsyncThunk<
  AmenitySlot,
  {
    amenitySlotId: string;
    amenityId: string;
    date: string;
    startTime: string;
    endTime: string;
  },
  { rejectValue: string }
>('amenitySlot/edit', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<AmenitySlot>>(
      '/amenity/slot/edit', 
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit amenity slot');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});