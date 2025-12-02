import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { BuildingManager, BuildingManagerListResponse } from '../actions/buildingManager';
import {
  listBuildingManagers,
  addBuildingManager,
  editBuildingManager,
  removeBuildingManager,
} from '../actions/buildingManager';

interface BuildingManagerState {
  buildingManagers: BuildingManager[];
  count: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: BuildingManagerState = {
  buildingManagers: [],
  count: 0,
  loading: false,
  actionLoading: false,
  error: null,
};

const buildingManagerSlice = createSlice({
  name: 'buildingManager',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // List
    builder
      .addCase(listBuildingManagers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listBuildingManagers.fulfilled, (state, action: PayloadAction<BuildingManagerListResponse>) => {
        state.loading = false;
        state.buildingManagers = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listBuildingManagers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Failed to load building managers';
      });

    // Add
    builder
      .addCase(addBuildingManager.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(addBuildingManager.fulfilled, (state, action: PayloadAction<BuildingManager>) => {
        state.actionLoading = false;
        state.buildingManagers.push(action.payload);
        state.count += 1;
      })
      .addCase(addBuildingManager.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to add building manager';
      });

    // Edit
    builder
      .addCase(editBuildingManager.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(editBuildingManager.fulfilled, (state, action: PayloadAction<BuildingManager>) => {
        state.actionLoading = false;
        const index = state.buildingManagers.findIndex((bm) => bm.id === action.payload.id);
        if (index !== -1) {
          state.buildingManagers[index] = action.payload;
        }
      })
      .addCase(editBuildingManager.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to edit building manager';
      });

    // Remove
    builder
      .addCase(removeBuildingManager.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(removeBuildingManager.fulfilled, (state, action: PayloadAction<string>) => {
        state.actionLoading = false;
        state.buildingManagers = state.buildingManagers.filter((bm) => bm.id !== action.payload);
        state.count -= 1;
      })
      .addCase(removeBuildingManager.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to remove building manager';
      });
  },
});

export const { clearError } = buildingManagerSlice.actions;
export default buildingManagerSlice.reducer;