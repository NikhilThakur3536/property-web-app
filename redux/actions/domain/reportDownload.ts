import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

const defaultParams = {
  fromDate: '2025-11-15',
  toDate: '2025-11-25',
  isCsv: false,
  propertyId: '',
  buildingId: '',
  homeServiceId: '',
  userId: '',
  serviceProviderId: '',
  bookingStatus: 'COMPLETED',
  homeServiceProductId: '',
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

    const contentType = String(response.headers?.["content-type"] || "");
    if (contentType.includes("application/json")) {
      // The server answered with an error body instead of a file.
      const text = await (response.data as Blob).text();
      let message = "Failed to download report";
      try {
        message = JSON.parse(text)?.message || message;
      } catch {}
      return rejectWithValue(message);
    }

    const blob = new Blob([response.data], {
      type: contentType || (isCsv ? "text/csv" : "application/pdf"),
    });
    const downloadUrl = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `report-${merged.fromDate}_to_${merged.toDate}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);

    return { success: true };

  } catch (error: any) {
    let message: any = "Failed to download report";
    const data = error.response?.data;
    if (data instanceof Blob) {
      try {
        message = JSON.parse(await data.text())?.message || message;
      } catch {}
    } else if (data) {
      message = data;
    }
    return rejectWithValue(message);
  }
};

export const fetchVisitReport = createAsyncThunk(
  "report/fetchVisitReport",
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/visit`, params, rejectWithValue)
);

export const fetchHomeServiceBookingReport = createAsyncThunk(
  "report/fetchHomeServiceBookingReport",
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/homeServiceBooking`, params, rejectWithValue)
);

export const fetchAmenityBookingReport = createAsyncThunk(
  "report/fetchAmenityBookingReport",
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/amenityBooking`, params, rejectWithValue)
);

export const fetchLandlordReport = createAsyncThunk(
  'report/fetchLandlordReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/landlord`, params, rejectWithValue)
);

export const fetchTenantReport = createAsyncThunk(
  'report/fetchTenantReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/tenant`, params, rejectWithValue,)
);

export const fetchUserPaymentDueReport = createAsyncThunk(
  'report/fetchUserPaymentDueReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/userPaymentDue`, params, rejectWithValue)
);
export const fetchReport = createAsyncThunk(
  'report/fetchReport',
  async (params: ReportParams = {}, { rejectWithValue }) =>
    downloadReport(`/analyticsReport/report`, params, rejectWithValue)
);
