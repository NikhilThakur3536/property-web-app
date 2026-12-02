import { createSlice } from '@reduxjs/toolkit';
import {
  getRentAgreement,
  getRentInvoice,
  getRentSettings,
  getRentSummary,
  listRentAgreements,
  listRentInvoices,
  listRentPayments,
  updateRentSettings,
  RentAgreement,
  RentInvoice,
  RentPayment,
  RentSettings,
  RentSummary,
} from '@/redux/actions/domain/rent';

interface ListState<T> {
  rows: T[];
  count: number;
  loading: boolean;
  error: string | null;
}

interface RentState {
  settings: RentSettings | null;
  settingsLoading: boolean;
  summary: RentSummary | null;
  summaryLoading: boolean;
  agreements: ListState<RentAgreement>;
  invoices: ListState<RentInvoice>;
  payments: ListState<RentPayment>;
  agreement: RentAgreement | null;
  agreementLoading: boolean;
  invoice: RentInvoice | null;
  invoiceLoading: boolean;
  error: string | null;
}

const emptyList = { rows: [], count: 0, loading: false, error: null };

const initialState: RentState = {
  settings: null,
  settingsLoading: false,
  summary: null,
  summaryLoading: false,
  agreements: { ...emptyList },
  invoices: { ...emptyList },
  payments: { ...emptyList },
  agreement: null,
  agreementLoading: false,
  invoice: null,
  invoiceLoading: false,
  error: null,
};

const rentSlice = createSlice({
  name: 'rent',
  initialState,
  reducers: {
    clearRentError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getRentSettings.pending, (s) => {
        s.settingsLoading = true;
      })
      .addCase(getRentSettings.fulfilled, (s, a) => {
        s.settingsLoading = false;
        s.settings = a.payload;
      })
      .addCase(getRentSettings.rejected, (s, a) => {
        s.settingsLoading = false;
        s.error = a.payload || 'Failed to load rent settings';
      })
      .addCase(updateRentSettings.fulfilled, (s, a) => {
        if (a.payload && typeof a.payload === 'object') s.settings = { ...s.settings, ...a.payload };
      })

      .addCase(getRentSummary.pending, (s) => {
        s.summaryLoading = true;
      })
      .addCase(getRentSummary.fulfilled, (s, a) => {
        s.summaryLoading = false;
        s.summary = a.payload;
      })
      .addCase(getRentSummary.rejected, (s, a) => {
        s.summaryLoading = false;
        s.error = a.payload || 'Failed to load rent summary';
      })

      .addCase(listRentAgreements.pending, (s) => {
        s.agreements.loading = true;
        s.agreements.error = null;
      })
      .addCase(listRentAgreements.fulfilled, (s, a) => {
        s.agreements = { rows: a.payload?.rows ?? [], count: a.payload?.count ?? 0, loading: false, error: null };
      })
      .addCase(listRentAgreements.rejected, (s, a) => {
        s.agreements.loading = false;
        s.agreements.error = a.payload || 'Failed to load agreements';
      })

      .addCase(listRentInvoices.pending, (s) => {
        s.invoices.loading = true;
        s.invoices.error = null;
      })
      .addCase(listRentInvoices.fulfilled, (s, a) => {
        s.invoices = { rows: a.payload?.rows ?? [], count: a.payload?.count ?? 0, loading: false, error: null };
      })
      .addCase(listRentInvoices.rejected, (s, a) => {
        s.invoices.loading = false;
        s.invoices.error = a.payload || 'Failed to load invoices';
      })

      .addCase(listRentPayments.pending, (s) => {
        s.payments.loading = true;
        s.payments.error = null;
      })
      .addCase(listRentPayments.fulfilled, (s, a) => {
        s.payments = { rows: a.payload?.rows ?? [], count: a.payload?.count ?? 0, loading: false, error: null };
      })
      .addCase(listRentPayments.rejected, (s, a) => {
        s.payments.loading = false;
        s.payments.error = a.payload || 'Failed to load payments';
      })

      .addCase(getRentAgreement.pending, (s) => {
        s.agreementLoading = true;
      })
      .addCase(getRentAgreement.fulfilled, (s, a) => {
        s.agreementLoading = false;
        s.agreement = a.payload;
      })
      .addCase(getRentAgreement.rejected, (s, a) => {
        s.agreementLoading = false;
        s.error = a.payload || 'Failed to load agreement';
      })

      .addCase(getRentInvoice.pending, (s) => {
        s.invoiceLoading = true;
      })
      .addCase(getRentInvoice.fulfilled, (s, a) => {
        s.invoiceLoading = false;
        s.invoice = a.payload;
      })
      .addCase(getRentInvoice.rejected, (s, a) => {
        s.invoiceLoading = false;
        s.error = a.payload || 'Failed to load invoice';
      });
  },
});

export const { clearRentError } = rentSlice.actions;
export default rentSlice.reducer;
