import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

const defaultParams = {
  fromDate: '2025-11-15',
  toDate: '2025-11-25',
  isCsv: false,
  userId: undefined as string | undefined,
} as const;

interface ReportParams {
  fromDate?: string;
  toDate?: string;
  userId?: string;
  isCsv?: boolean;
}

interface TenantPaymentReportState {
  loading: boolean;
  error: string | null;
  success: boolean;
}

const initialState: TenantPaymentReportState = {
  loading: false,
  error: null,
  success: false,
};

const downloadTenantPaymentReport = async (
  params: ReportParams,
  rejectWithValue: any
) => {
  try {
    const mergedParams = { ...defaultParams, ...params };

    const response = await api.get('/analyticsReport/tenantVisePayment', {
      params: mergedParams,
      responseType: 'blob',
    });

    const isCsv = mergedParams.isCsv || false;
    const extension = isCsv ? 'csv' : 'pdf';
    const fileType = isCsv ? 'text/csv' : 'application/pdf';

    const blob = new Blob([response.data], { type: fileType });
    const downloadUrl = window.URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `tenant-payment-report_${mergedParams.fromDate}_to_${mergedParams.toDate}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(downloadUrl);

    return { success: true };
  } catch (error: any) {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Failed to download tenant payment report';
    return rejectWithValue(message);
  }
};

export const fetchTenantPaymentReport = createAsyncThunk(
  'report/fetchTenantPaymentReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadTenantPaymentReport(params, rejectWithValue)
);

const tenantPaymentReportSlice = createSlice({
  name: 'tenantPaymentReport',
  initialState,
  reducers: {
    resetTenantPaymentReportState: (state) => {
      state.loading = false;
      state.error = null;
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTenantPaymentReport.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(
        fetchTenantPaymentReport.fulfilled,
        (state, action: PayloadAction<{ success: boolean }>) => {
          state.loading = false;
          state.success = true;
        }
      )
      .addCase(fetchTenantPaymentReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.success = false;
      });
  },
});

export const { resetTenantPaymentReportState } = tenantPaymentReportSlice.actions;

export default tenantPaymentReportSlice.reducer;