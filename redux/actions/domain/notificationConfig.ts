import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface NotificationConfig {
  id: string;
  domainEmailNotification: boolean;
  buildingManagerEmailNotification: boolean;
  otherEmailNotification: string | null;
  domainPushNotification: boolean;
  buildingManagerPushNotification: boolean;
  domainId: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationConfigListResponse {
  count: number;
  rows: NotificationConfig[];
}

export interface NotificationConfigEditPayload {
  domainEmailNotification?: boolean;
  buildingManagerEmailNotification?: boolean;
  otherEmailNotification?: string | null;
  domainPushNotification?: boolean;
  buildingManagerPushNotification?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listNotificationConfigs = createAsyncThunk<
  NotificationConfigListResponse,
  { limit?: number; offset?: number },
  { rejectValue: string }
>('notificationConfig/list', async (params = { limit: 10, offset: 0 }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<NotificationConfigListResponse>>(
      '/notificationConfig/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch notification configs');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const editNotificationConfig = createAsyncThunk<
  NotificationConfig,
  NotificationConfigEditPayload,
  { rejectValue: string }
>('notificationConfig/edit', async (payload, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<NotificationConfig>>(
      '/notificationConfig/edit',
      payload
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to update notification config');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});