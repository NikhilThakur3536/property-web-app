import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Visit, VisitListResponse, VisitResponse } from '@/redux/actions/domain/visit';
import { listVisits, editVisitStatus } from '@/redux/actions/domain/visit';

interface VisitState {
  visits: Visit[];
  count: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: VisitState = {
  visits: [],
  count: 0,
  loading: false,
  actionLoading: false,
  error: null,
};

const visitSlice = createSlice({
  name: 'visit',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // === List Visits ===
    builder
      .addCase(listVisits.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listVisits.fulfilled, (state, action: PayloadAction<VisitListResponse>) => {
        state.loading = false;
        state.visits = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listVisits.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load visits';
      });

    // === Edit Visit Status ===
    builder
      .addCase(editVisitStatus.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(editVisitStatus.fulfilled, (state, action: PayloadAction<VisitResponse>) => {
        state.actionLoading = false;
        const updatedVisit = action.payload;
        const index = state.visits.findIndex((v) => v.id === updatedVisit.id);
        if (index !== -1) {
          state.visits[index] = {
      ...state.visits[index],
      ...updatedVisit,
        }
      }
  })
      .addCase(editVisitStatus.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload || 'Failed to update visit status';
      });
  },
});

export const { clearError } = visitSlice.actions;
export default visitSlice.reducer;