import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listDomainBuildingTowers,
  addDomainBuildingTower,
  editDomainBuildingTower,
  removeDomainBuildingTower,
} from '../actions/domainBuildingTower';

export interface BuildingTower {
  id: string;
  name: { en: string; ar?: string };
  totalUnits: number;
  floors: number;
  buildingId: string;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  domainId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BuildingTowerListResponse {
  count: number;
  rows: BuildingTower[];
}

interface DomainBuildingTowerState {
  towers: BuildingTower[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  currentTower: BuildingTower | null;
}

const initialState: DomainBuildingTowerState = {
  towers: [],
  totalCount: 0,
  loading: false,
  error: null,
  currentTower: null,
};

const domainBuildingTowerSlice = createSlice({
  name: 'domainBuildingTower',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCurrentTower: (state) => {
      state.currentTower = null;
    },
  },
  extraReducers: (builder) => {
    // List
    builder
      .addCase(listDomainBuildingTowers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listDomainBuildingTowers.fulfilled, (state, action: PayloadAction<BuildingTowerListResponse>) => {
        state.loading = false;
        state.towers = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listDomainBuildingTowers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch towers';
      })

      // Add
      .addCase(addDomainBuildingTower.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addDomainBuildingTower.fulfilled, (state, action: PayloadAction<BuildingTower>) => {
        state.loading = false;
        state.currentTower = action.payload;
        state.towers.unshift(action.payload);
        state.totalCount += 1;
      })
      .addCase(addDomainBuildingTower.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to add tower';
      })

      // Edit
      .addCase(editDomainBuildingTower.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editDomainBuildingTower.fulfilled, (state, action: PayloadAction<BuildingTower>) => {
        state.loading = false;
        state.currentTower = action.payload;
        const index = state.towers.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.towers[index] = action.payload;
        }
      })
      .addCase(editDomainBuildingTower.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to edit tower';
      })

      // Remove
      .addCase(removeDomainBuildingTower.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeDomainBuildingTower.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.towers = state.towers.filter((t) => t.id !== action.payload);
        state.totalCount -= 1;
        if (state.currentTower?.id === action.payload) {
          state.currentTower = null;
        }
      })
      .addCase(removeDomainBuildingTower.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to remove tower';
      });
  },
});

export const { clearError, clearCurrentTower } = domainBuildingTowerSlice.actions;

export default domainBuildingTowerSlice.reducer;