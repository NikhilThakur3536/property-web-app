
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { listUserActivities,UserActivityListResponse } from '@/redux/actions/domain/domainUserActivity';

interface UserActivityState {
  activities: UserActivityListResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserActivityState = {
  activities: null,
  loading: false,
  error: null,
};

const userActivitySlice = createSlice({
  name: 'domainUserActivity',
  initialState,
  reducers: {
    clearUserActivities: (state) => {
      state.activities = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listUserActivities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        listUserActivities.fulfilled,
        (state, action: PayloadAction<UserActivityListResponse>) => {
          state.loading = false;
          state.activities = action.payload;
        }
      )
      .addCase(listUserActivities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearUserActivities } = userActivitySlice.actions;
export default userActivitySlice.reducer;