import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  fetchVisitReport,
  fetchHomeServiceBookingReport,
  fetchAmenityBookingReport,
  fetchLandlordReport,
  fetchReport,
  fetchTenantReport,
  fetchUserPaymentDueReport
} from '@/redux/actions/domain/reportDownload';

interface ReportState {
  visitReport: Blob | any | null;
  homeServiceReport: Blob | any | null;
  amenityReport: Blob | any | null;
  report:Blob | any | null;
  landlordReport:Blob | any | null;
  tenantReport:Blob | any | null;
  userPaymentReport:Blob | any | null;

  loadingVisit: boolean;
  loadingHomeService: boolean;
  loadingAmenity: boolean;
  loadingReport: boolean;
  loadingTenantReport: boolean;
  loadingLandlordReport: boolean;
  loadingUserPaymentReport: boolean;

  error: string | null;
}

const initialState: ReportState = {
  visitReport: null,
  homeServiceReport: null,
  amenityReport: null,
  report:null,
  landlordReport:null,
  tenantReport:null,
  userPaymentReport:null,

  loadingVisit: false,
  loadingHomeService: false,
  loadingAmenity: false,
  loadingReport:false,
  loadingTenantReport:false,
  loadingLandlordReport:false,
  loadingUserPaymentReport:false,

  error: null,
};

const reportSlice = createSlice({
  name: 'reportDownload',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearReports: (state) => {
      state.visitReport = null;
      state.homeServiceReport = null;
      state.amenityReport = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVisitReport.pending, (state) => {
        state.loadingVisit = true;
        state.error = null;
      })
      .addCase(fetchVisitReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingVisit = false;
        state.visitReport = action.payload;
      })
      .addCase(fetchVisitReport.rejected, (state, action) => {
        state.loadingVisit = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(fetchHomeServiceBookingReport.pending, (state) => {
        state.loadingHomeService = true;
        state.error = null;
      })
      .addCase(fetchHomeServiceBookingReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingHomeService = false;
        state.homeServiceReport = action.payload;
      })
      .addCase(fetchHomeServiceBookingReport.rejected, (state, action) => {
        state.loadingHomeService = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(fetchAmenityBookingReport.pending, (state) => {
        state.loadingAmenity = true;
        state.error = null;
      })
      .addCase(fetchAmenityBookingReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingAmenity = false;
        state.amenityReport = action.payload;
      })
      .addCase(fetchAmenityBookingReport.rejected, (state, action) => {
        state.loadingAmenity = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(fetchReport.pending, (state) => {
        state.loadingReport = true;
        state.error = null;
      })
      .addCase(fetchReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingReport = false;
        state.amenityReport = action.payload;
      })
      .addCase(fetchReport.rejected, (state, action) => {
        state.loadingReport = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(fetchTenantReport.pending, (state) => {
        state.loadingTenantReport = true;
        state.error = null;
      })
      .addCase(fetchTenantReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingTenantReport = false;
        state.tenantReport = action.payload;
      })
      .addCase(fetchTenantReport.rejected, (state, action) => {
        state.loadingTenantReport = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(fetchLandlordReport.pending, (state) => {
        state.loadingLandlordReport = true;
        state.error = null;
      })
      .addCase(fetchLandlordReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingLandlordReport = false;
        state.landlordReport = action.payload;
      })
      .addCase(fetchLandlordReport.rejected, (state, action) => {
        state.loadingLandlordReport = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(fetchUserPaymentDueReport.pending, (state) => {
        state.loadingUserPaymentReport = true;
        state.error = null;
      })
      .addCase(fetchUserPaymentDueReport.fulfilled, (state, action: PayloadAction<Blob | any>) => {
        state.loadingUserPaymentReport = false;
        state.landlordReport = action.payload;
      })
      .addCase(fetchUserPaymentDueReport.rejected, (state, action) => {
        state.loadingUserPaymentReport = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, clearReports } = reportSlice.actions;
export default reportSlice.reducer;