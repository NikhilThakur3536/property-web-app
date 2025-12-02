import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listReports,
  editReportStatus,
  Report,
  ReportListResponse,
  ReportResponse,
} from '@/redux/actions/domain/report';

interface ReportState {
  reports: Report[];
  total: number;
  loading: boolean;
  error: string | null;
}

const initialState: ReportState = {
  reports: [],
  total: 0,
  loading: false,
  error: null,
};

const reportSlice = createSlice({
  name: 'report',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listReports.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listReports.fulfilled, (state, action: PayloadAction<ReportListResponse>) => {
        state.loading = false;
        state.reports = action.payload.rows;
        state.total = action.payload.count;
      })
      .addCase(listReports.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load reports';
      });

    builder
      .addCase(editReportStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        editReportStatus.fulfilled,
        (state, action: PayloadAction<ReportResponse>) => {
          state.loading = false;
          const updatedReport = action.payload;

          const index = state.reports.findIndex((r) => r.id === updatedReport.id);
          if (index !== -1) {
            state.reports[index] = {
              ...state.reports[index],
              ...updatedReport,
              reportDocuments: state.reports[index].reportDocuments,
            } as Report;
          }
        }
      )
      .addCase(editReportStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to update report status';
      });
  },
});

export const { clearError } = reportSlice.actions;
export default reportSlice.reducer;