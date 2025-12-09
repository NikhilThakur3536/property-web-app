  import { createAsyncThunk } from '@reduxjs/toolkit';
  import api from '@/lib/axiosInstance';

  export interface Name {
    en: string;
    ar:string;
  }

  export interface Location {
    lat: number;
    lng: number;
  }
  export interface User {
  id: string;
  firstName: Name;
  lastName: Name;
}
export interface ReportCategory {
  id: string;
  name: Name;
}

export interface ReportPriority {
  id: string;
  name: Name;
}

  export interface Report {
    id: string;
    title: Name;
    description: Name | null;
    location: Location | null;
    documents: any | null;
    reportCategoryId: string;
    reportPriorityId: string;
    createdBy: string;
    isAnonymous: boolean;
    reportStatus: 'PENDING' | 'IN PROGRESS' | 'COMPLETED' | 'CANCELLED';
    domainId: string;
    status: 'ACTIVE' | 'INACTIVE';
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
    reportDocuments: any[];
    user?: User;
    reportCategory?: ReportCategory;
    reportPriority?: ReportPriority;
  }

  export interface ReportListResponse {
    count: number;
    rows: Report[];
  }

  export interface ReportResponse {
    id: string;
    title: Name;
    description: Name | null;
    location: Location | null;
    documents: any | null;
    reportCategoryId: string;
    reportPriorityId: string;
    createdBy: string;
    isAnonymous: boolean;
    reportStatus: 'PENDING' | 'COMPLETED' | 'CANCELLED'| 'IN PROGRESS';
    domainId: string;
    status: 'ACTIVE' | 'INACTIVE';
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
  }

  export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
  }

  // List Reports
  export const listReports = createAsyncThunk<
    ReportListResponse,
    {
      reportCategoryId?: string;
      reportPriorityId?: string;
      limit?: number;
      buildingId?:string;
      offset?: number;
      reportStatus?: 'PENDING' | 'IN PROGRESS' | 'COMPLETED' | 'CANCELLED';
      status?: 'ACTIVE' | 'INACTIVE';
      searchKey?: string
    },
    { rejectValue: string }
  >('report/list', async (params, { rejectWithValue }) => {
    try {
      const response = await api.post<ApiResponse<ReportListResponse>>(
        '/report/list',
        params
      );

      if (!response.data.success || !response.data.data) {
        return rejectWithValue(response.data.message || 'Failed to fetch reports');
      }

      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
    }
  });

  // Edit Report Status
  export const editReportStatus = createAsyncThunk<
    ReportResponse,
    {
      reportId: string;
      reportStatus: 'PENDING' | 'IN PROGRESS' | 'COMPLETED' | 'CANCELLED';
    },
    { rejectValue: string }
  >('report/editStatus', async ({ reportId, reportStatus }, { rejectWithValue }) => {
    try {
      const response = await api.post<ApiResponse<ReportResponse>>(
        '/report/edit/status',
        { reportId, reportStatus }
      );

      if (!response.data.success || !response.data.data) {
        return rejectWithValue(response.data.message || 'Failed to update report status');
      }

      return response.data.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
    }
  });