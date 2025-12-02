import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { VisitPurpose } from '@/redux/actions/domain/visitPurpose';
import {
  listVisitPurposes,
  addVisitPurpose,
  editVisitPurpose,
  removeVisitPurpose,
  VisitPurposeListResponse
} from '@/redux/actions/domain/visitPurpose';

interface VisitPurposeState {
  purposes: VisitPurpose[];
  count: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: VisitPurposeState = {
  purposes: [],
  count: 0,
  loading: false,
  actionLoading: false,
  error: null,
};

const visitPurposeSlice = createSlice({
  name: 'visitPurpose',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // === List ===
    builder
      .addCase(listVisitPurposes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listVisitPurposes.fulfilled, (state, action: PayloadAction<VisitPurposeListResponse>) => {
        state.loading = false;
        state.purposes = action.payload.rows ?? [];
        state.count = action.payload.count ?? 0;
      })
      .addCase(listVisitPurposes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load visit purposes';
      });

    // === Add ===
    builder
      .addCase(addVisitPurpose.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(addVisitPurpose.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.purposes.push(action.payload);
        state.count += 1;
      })
      .addCase(addVisitPurpose.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload || 'Failed to add visit purpose';
      });

    // === Edit ===
    builder
      .addCase(editVisitPurpose.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(editVisitPurpose.fulfilled, (state, action) => {
        state.actionLoading = false;
        const index = state.purposes.findIndex((p) => p.id === action.payload.id);
        if (index !== -1) {
          state.purposes[index] = action.payload;
        }
      })
      .addCase(editVisitPurpose.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload || 'Failed to edit visit purpose';
      });

    // === Remove ===
    builder
      .addCase(removeVisitPurpose.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(removeVisitPurpose.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.purposes = state.purposes.filter((p) => p.id !== action.payload);
        state.count -= 1;
      })
      .addCase(removeVisitPurpose.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload || 'Failed to remove visit purpose';
      });
  },
});

export const { clearError } = visitPurposeSlice.actions;
export default visitPurposeSlice.reducer;