import { createSlice } from '@reduxjs/toolkit';
import {
  listMoveOuts,
  updateMoveOut,
} from '@/redux/actions/domain/moveOut';
import { MoveOutAttributes } from '@/redux/actions/domain/moveOut';

interface MoveOutState {
  moveOuts: MoveOutAttributes[];
  count: number;
  loading: boolean;
  updating: boolean;
  error: string | null;
  updateError: string | null;
}

const initialState: MoveOutState = {
  moveOuts: [],
  count: 0,
  loading: false,
  updating: false,
  error: null,
  updateError: null,
};

const moveOutSlice = createSlice({
  name: 'moveOut',
  initialState,
  reducers: {
    clearMoveOutError: (state) => {
      state.error = null;
    },
    clearUpdateError: (state) => {
      state.updateError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listMoveOuts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listMoveOuts.fulfilled, (state, action) => {
        state.loading = false;
        state.moveOuts = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listMoveOuts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load move-outs';
      })

      .addCase(updateMoveOut.pending, (state) => {
        state.updating = true;
        state.updateError = null;
      })
      .addCase(updateMoveOut.fulfilled, (state, action) => {
        state.updating = false;

        const updatedMoveOut = action.payload;
        const index = state.moveOuts.findIndex((item) => item.id === updatedMoveOut.id);

        if (index !== -1) {
          state.moveOuts[index] = updatedMoveOut;
        }
      })
      .addCase(updateMoveOut.rejected, (state, action) => {
        state.updating = false;
        state.updateError = action.payload || 'Failed to update move-out status';
      });
  },
});

export const { clearMoveOutError, clearUpdateError } = moveOutSlice.actions;
export default moveOutSlice.reducer;