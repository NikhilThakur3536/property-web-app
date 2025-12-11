import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface InvoiceData {
  id: string;
  invoiceNumber?: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';
  dueDate: string;
  createdAt: string;
  paymentLink?: string;
  [key: string]: any;
}

export interface GetInvoiceResponse {
  success: boolean;
  data?: InvoiceData;
  message?: string;
}

export interface GetInvoicePayload {
  invoiceId: string;
}

export const getInvoice = createAsyncThunk<
  InvoiceData,
  GetInvoicePayload,
  { rejectValue: string }
>('payment/getInvoice', async ({ invoiceId }, { rejectWithValue }) => {
  try {
    const response = await api.get<GetInvoiceResponse>(
      `/payment/get-invoice/${invoiceId}`
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch invoice');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});