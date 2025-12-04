import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

const defaultParams = {
  fromDate: '2025-11-15',
  toDate: '2025-11-25',
  isCsv: false,
  propertyId: '1c78a46e-0184-4345-9bc8-3c56d17149fd',
  buildingId: '1c78a46e-0184-4345-9bc8-3c56d17149fd',
  homeServiceId: '1c78a46e-0184-4345-9bc8-3c56d17149fd',
  userId: '1c78a46e-0184-4345-9bc8-3c56d17149fd',
  serviceProviderId: '1c78a46e-0184-4345-9bc8-3c56d17149fd',
  bookingStatus: 'COMPLETED',
  homeServiceProductId: '1c78a46e-0184-4345-9bc8-3c56d17149fd',
} as const;

interface ReportParams {
  fromDate?: string;
  toDate?: string;
  isCsv?: boolean;
  propertyId?: string;
  buildingId?: string;
  homeServiceId?: string;
  userId?: string;
  serviceProviderId?: string;
  bookingStatus?: string;
  homeServiceProductId?: string;
}

const downloadReport = async (url: string, params: ReportParams, rejectWithValue: any) => {
  try {
    const merged = { ...defaultParams, ...params };

    const response = await api.get(url, {
      params: merged,
      responseType: "blob",
    });

    const isCsv = merged.isCsv;
    const extension = isCsv ? "csv" : "pdf";

    const blob = new Blob([response.data]);
    const downloadUrl = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `report-${merged.fromDate}_to_${merged.toDate}.${extension}`;
    link.click();

    window.URL.revokeObjectURL(downloadUrl);

    return { success: true };

  } catch (error: any) {
    return rejectWithValue(error.response?.data || "Failed to download report");
  }
};

export const fetchVisitReport = createAsyncThunk(
  "report/fetchVisitReport",
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/visit`, params, rejectWithValue)
);

export const fetchHomeServiceBookingReport = createAsyncThunk(
  "report/fetchHomeServiceBookingReport",
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/homeServiceBooking`, params, rejectWithValue)
);

export const fetchAmenityBookingReport = createAsyncThunk(
  "report/fetchAmenityBookingReport",
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/amenityBooking`, params, rejectWithValue)
);

export const fetchLandlordReport = createAsyncThunk(
  'report/fetchLandlordReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/landlord`, params, rejectWithValue)
);

export const fetchTenantReport = createAsyncThunk(
  'report/fetchTenantReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/tenant`, params, rejectWithValue,)
);

export const fetchUserPaymentDueReport = createAsyncThunk(
  'report/fetchUserPaymentDueReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/userPaymentDue`, params, rejectWithValue)
);
export const fetchReport = createAsyncThunk(
  'report/fetchReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`domain/analyticsReport/report`, params, rejectWithValue)
);
