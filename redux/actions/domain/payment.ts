import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

// Shared interfaces
export interface Name {
  en?: string;
  ar?: string;
}

export interface BuildingProperty {
  name:{
    ar?:string;
    en?:string;
  }
}

export interface User {
  id: string;
  firstName: Name;
  lastName: Name;
  email: string;
  phoneNumber: string;
  homeAddress: Name;
  deliveryAddress: Name;
  password?: string;
  otp?: string | null;
  buildingId: string;
  buildingTowerId?: string;
  roleId: string;
  domainId: string;
  status: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  refNumber: string;
  invoiceNumber: string;
  type: string;
  amount: string;
  paymentDate: string;
  userId: string;
  propertyId?: string | null;
  buildingId?: string | null;
  stripeSessionId?: string | null;
  paymentStatus: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  domainId: string;
  isDeleted: boolean;
  status: string;
  building:BuildingProperty;
  property:BuildingProperty;
  createdAt: string;
  updatedAt: string;
  user?: User;
}

export interface PaymentListResponse {
  count: number;
  rows: Payment[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Payments
export const listPayments = createAsyncThunk<
  PaymentListResponse,
  {
    limit?: number;
    offset?: number;
    type?: string;
    searchKey?: string;
    paymentStatus?: string;
    buildingId?: string;
    userId?: string;
    propertyId?: string;
  },
  { rejectValue: string }
>('payment/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<PaymentListResponse>>(
      'domain/payment/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch payments');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});