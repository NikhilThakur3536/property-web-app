import { createSlice } from '@reduxjs/toolkit';
import {
  listMoveIns,
  updateMoveIn, 
} from '@/redux/actions/domain/moveIn';
import { MoveInAttributes } from '@/redux/actions/domain/moveIn';

interface MoveInState {
  moveIns: MoveInAttributes[];
  count: number;
  loading: boolean;
  updating: boolean;    
  error: string | null;
  updateError: string | null;
}

const initialState: MoveInState = {
  moveIns: [],
  count: 0,
  loading: false,
  updating: false,
  error: null,
  updateError: null,
};

const moveInSlice = createSlice({
  name: 'moveIn',
  initialState,
  reducers: {
    clearMoveInError: (state) => {
      state.error = null;
    },
    clearUpdateError: (state) => {
      state.updateError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listMoveIns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listMoveIns.fulfilled, (state, action) => {
        state.loading = false;
        state.moveIns = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listMoveIns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load move-ins';
      })

      .addCase(updateMoveIn.pending, (state) => {
        state.updating = true;
        state.updateError = null;
      })
      .addCase(updateMoveIn.fulfilled, (state, action) => {
        state.updating = false;

        const updatedMoveIn = action.payload;
        const index = state.moveIns.findIndex((item) => item.id === updatedMoveIn.id);

        if (index !== -1) {
          state.moveIns[index] = updatedMoveIn;
        }
      })
      .addCase(updateMoveIn.rejected, (state, action) => {
        state.updating = false;
        state.updateError = action.payload || 'Failed to update move-in status';
      });
  },
});

export const { clearMoveInError, clearUpdateError } = moveInSlice.actions;
export default moveInSlice.reducer;