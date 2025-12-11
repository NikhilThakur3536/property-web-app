import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { getInvoice, InvoiceData } from '@/redux/actions/domain/invoice';

interface PaymentState {
  invoice: InvoiceData | null;
  loading: boolean;
  error: string | null;
}

const initialState: PaymentState = {
  invoice: null,
  loading: false,
  error: null,
};

const paymentSlice = createSlice({
  name: 'paymentInvoice',
  initialState,
  reducers: {
    clearInvoice(state) {
      state.invoice = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getInvoice.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getInvoice.fulfilled, (state, action: PayloadAction<InvoiceData>) => {
        state.loading = false;
        state.invoice = action.payload;
      })
      .addCase(getInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load invoice';
      });
  },
});

export const { clearInvoice } = paymentSlice.actions;
export default paymentSlice.reducer;