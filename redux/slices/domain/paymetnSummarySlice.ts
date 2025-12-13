import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { fetchPaymentSummary, PaymentSummaryItem } from '@/redux/actions/domain/paymentSummary'; 

interface PaymentSummaryState {
  data: PaymentSummaryItem[];
  loading: boolean;
  error: string | null;
}

const initialState: PaymentSummaryState = {
  data: [],
  loading: false,
  error: null,
};

const paymentSummarySlice = createSlice({
  name: 'paymentSummary',
  initialState,
  reducers: {
    clearPaymentSummary(state) {
      state.data = [];
      state.error = null;
    },
    clearPaymentSummaryError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPaymentSummary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchPaymentSummary.fulfilled,
        (state, action: PayloadAction<PaymentSummaryItem[]>) => {
          state.loading = false;
          state.data = action.payload;
        }
      )
      .addCase(fetchPaymentSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load payment summary';
      });
  },
});

export const { clearPaymentSummary, clearPaymentSummaryError } =
  paymentSummarySlice.actions;

export default paymentSummarySlice.reducer;