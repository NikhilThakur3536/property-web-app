import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface AmenityBooking {
  id: string;
  amenityId: string;
  amenity:{
    name:{
      ar?:string,
      en?:string
    }
  }
  amenityDate: string;
  propertyId: string;
  guests: number;
  userId: string;
  domainId: string;
  amenityStatus: 'PENDING' | 'CONFIRMED' | 'COMPLETED';
  status: string;
  note: string;
  eventStatus: string;
  paymentStatus: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AmenityBookingListResponse {
  success: boolean;
  data: {
    count: number;
    rows: AmenityBooking[];
  };
}

export interface ListAmenityBookingsParams {
  propertyId?: string;
  offset?: number;
  limit?: number;
  searchKey?:string;
  buildingId?:string;
}

export interface EditAmenityBookingParams {
  bookingId: string;
  amenityStatus?: 'PENDING' | 'CONFIRMED' | 'COMPLETED';
}


export const listAmenityBookings = createAsyncThunk<
  AmenityBookingListResponse,
  ListAmenityBookingsParams,
  { rejectValue: string }
>('amenityBooking/list', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/amenity/booking/list', params);
    return data;
  } catch (error: any) {
    const message = error.response?.data?.message || 'Failed to fetch amenity bookings';
    return rejectWithValue(message);
  }
});

export const editAmenityBooking = createAsyncThunk<
  AmenityBooking,
  EditAmenityBookingParams,
  { rejectValue: string }
>('amenityBooking/edit', async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/amenity/booking/edit', params);
    return data.data; 
  } catch (error: any) {
    const message = error.response?.data?.message || 'Failed to update booking';
    return rejectWithValue(message);
  }
});