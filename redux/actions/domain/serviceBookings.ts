import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';


export enum HomeServiceStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
}

export interface Details{
  title:{
    ar:string;
    en:string;
  }
}

export interface Name{
  name:{
    ar?:string;
    en:string;
  }
}

export interface Service{
  title:{
    ar:string;
    en:string;
  }
}

export interface User{
  firstName:{
    ar:string;
    en:string;
  }
  lastName:{
    ar:string;
    en:string;
  }
}

export interface BookingRow {
  id: string;
  bookingDate: string;
  user: User;
  property: Details;
  homeService: Service;
  serviceProvider:{
    id:string,
    name:{
      en:string,
      ar?:string,
    }
  };
  homeServiceProduct: Name;
  domainId: string;
  homeServiceStatus: HomeServiceStatus;
  paymentStatus: string;
  priority:string;
  eventStatus: string;           
  note: string | null;
  status: string;                
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}


export interface BookingListResponse {
  count: number;
  rows: BookingRow[];
}

export type BookingEditResponse = BookingRow;

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}


export const listHomeServiceBookings = createAsyncThunk<
  BookingListResponse,
  { propertyId?: string; offset?: number; limit?: number,searchKey?: string },
  { rejectValue: string }
>('booking/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BookingListResponse>>(
      '/homeService/booking/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch booking list');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const editHomeServiceBooking = createAsyncThunk<
  BookingEditResponse,
  { bookingId: string; homeServiceStatus?: HomeServiceStatus,serviceProviderId?:string,priority?:string },
  { rejectValue: string }
>('booking/edit', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<BookingEditResponse>>(
      '/homeService/booking/edit',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to update booking');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});