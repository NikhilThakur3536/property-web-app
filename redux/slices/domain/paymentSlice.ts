import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { listPayments } from '@/redux/actions/domain/payment'; 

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
  building:BuildingProperty;
  property:BuildingProperty;
  isDeleted: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
}

export interface PaymentListResponse {
  count: number;
  rows: Payment[];
}

interface PaymentState {
  payments: Payment[];
  totalCount: number;
  loading: boolean;
  error: string | null;
}

const initialState: PaymentState = {
  payments: [],
  totalCount: 0,
  loading: false,
  error: null,
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    clearPaymentError: (state) => {
      state.error = null;
    },
    clearPayments: (state) => {
      state.payments = [];
      state.totalCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      // List Payments
      .addCase(listPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listPayments.fulfilled, (state, action: PayloadAction<PaymentListResponse>) => {
        state.loading = false;
        state.payments = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearPaymentError, clearPayments } = paymentSlice.actions;

export default paymentSlice.reducer;