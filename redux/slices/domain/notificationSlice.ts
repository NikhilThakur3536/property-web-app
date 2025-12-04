import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Notification {
  id: string;
  title: string;
  message: string;
  eventType: string;
  eventId: string;
  isRead: boolean;
  userId: string;
  buildingId: string;
  domainId: string;
  createdAt: string;   
  updatedAt: string;   
}

export interface NotificationListResponse {
  count: number;
  rows: Notification[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}


export const listNotifications = createAsyncThunk<
  NotificationListResponse,
  { offset?: number; limit?: number },
  { rejectValue: string }
>('notification/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<NotificationListResponse>>(
      'domain/notification/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch notifications');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

export const markNotificationsAsRead = createAsyncThunk<
  string, 
  { notificationIds: string[] },
  { rejectValue: string }
>('notification/markAsRead', async ({ notificationIds }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/notification/update',
      { notificationIds }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to update notifications');
    }

    return response.data.message ?? 'Notifications updated';
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Network error'
    );
  }
});

interface NotificationState {
  list: Notification[];
  total: number;
  loading: boolean;
  error: string | null;
}

const initialState: NotificationState = {
  list: [],
  total: 0,
  loading: false,
  error: null,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    clearNotifications(state) {
      state.list = [];
      state.total = 0;
      state.error = null;
    },
    markOneAsRead(state, action: PayloadAction<string>) {
      const id = action.payload;
      const notif = state.list.find((n) => n.id === id);
      if (notif) notif.isRead = true;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(listNotifications.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(listNotifications.fulfilled, (state, action) => {
      state.loading = false;
      state.list = action.payload.rows;
      state.total = action.payload.count;
    });
    builder.addCase(listNotifications.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload ?? 'Unknown error';
    });

    builder.addCase(markNotificationsAsRead.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(markNotificationsAsRead.fulfilled, (state, _action) => {
      state.loading = false;
      state.list = state.list.filter((n) => !n.isRead);
    });
    builder.addCase(markNotificationsAsRead.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload ?? 'Unknown error';
    });
  },
});

export const { clearNotifications, markOneAsRead } = notificationSlice.actions;
export default notificationSlice.reducer;