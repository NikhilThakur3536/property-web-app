import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface PaymentSummaryParams {
  userId: string;
  fromDate: string; 
  toDate: string;   
}

export interface PaymentSummaryItem {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  building: string;
  property: string;
  totalAmount: number;
  totalPaidAmount: number;
  totalUnpaidAmount: number;
  totalHomeServiceCharges:number;
  totalOutstanding: number;
  paidCount: number;
  unpaidCount: number;
}

export interface PaymentSummaryResponse {
  success: boolean;
  data: PaymentSummaryItem[];
  message?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const fetchPaymentSummary = createAsyncThunk<
  PaymentSummaryItem[],                    
  PaymentSummaryParams,                     
  { rejectValue: string }                   
>('paymentSummary/fetch', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<PaymentSummaryItem[]>>(
      '/payment/payment-summary',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch payment summary');
    }

    return response.data.data;
  } catch (error: any) {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An error occurred while fetching payment summary';
    return rejectWithValue(message);
  }
});