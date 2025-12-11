import { createSlice } from '@reduxjs/toolkit';
import {
  listNotificationConfigs,
  editNotificationConfig,
  NotificationConfig
} from '@/redux/actions/domain/notificationConfig';

const initialState: {
  list: NotificationConfig[];
  totalCount: number;
  loading: boolean;
  error: string | null;
} = {
  list: [],
  totalCount: 0,
  loading: false,
  error: null,
};

const notificationConfigSlice = createSlice({
  name: 'notificationConfig',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // List
      .addCase(listNotificationConfigs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listNotificationConfigs.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listNotificationConfigs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load configs';
      })

      .addCase(editNotificationConfig.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editNotificationConfig.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.list.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.list[index] = action.payload;
        }
      })
      .addCase(editNotificationConfig.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to update config';
      });
  },
});

export default notificationConfigSlice.reducer;