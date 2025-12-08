import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';


export interface UserActivity {
  id: string;
  eventType: string;
  eventId: string;
  userId: string;
  userName:string;
  user:{
    firstName:{
      ar?:string;
      en:string;
    }
  }
  userAvatar:string;
  domainId: string;
  message: string;
  action: string;
  userType: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserActivityListResponse {
  count: number;
  rows: UserActivity[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const listUserActivities = createAsyncThunk<
  UserActivityListResponse,
  { limit?: number; offset?: number; searchKey?: string },
  { rejectValue: string }
>('userActivity/list', async (params = {}, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<UserActivityListResponse>>(
      '/domain/userActivity/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch user activities');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});