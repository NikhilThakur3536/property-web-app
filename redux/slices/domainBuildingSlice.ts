import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listDomainBuildings,
  addDomainBuilding,
  editDomainBuilding,
  removeDomainBuilding,
} from '../actions/domainBuilding';

export interface Building {
  id: string;
  name: { en: string; ar?: string };
  type: 'SOCIETY' | 'HOUSE' | 'APARTMENT' | 'OFFICE' | 'MIXED' | 'VILLA_GROUP' | 'BUILDING' | '';
  totalArea: number | null;
  totalParking: number | null;
  address: { en: string; ar?: string } | null;
  domainId: string;
  isDeleted: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  buildingTower?: {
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
  };
}

export interface BuildingListResponse {
  count: number;
  rows: Building[];
}

interface DomainBuildingState {
  buildings: Building[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  currentBuilding: Building | null;
}

const initialState: DomainBuildingState = {
  buildings: [],
  totalCount: 0,
  loading: false,
  error: null,
  currentBuilding: null,
};

const domainBuildingSlice = createSlice({
  name: 'domainBuilding',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCurrentBuilding: (state) => {
      state.currentBuilding = null;
    },
  },
  extraReducers: (builder) => {
    // List
    builder
      .addCase(listDomainBuildings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listDomainBuildings.fulfilled, (state, action: PayloadAction<BuildingListResponse>) => {
        state.loading = false;
        state.buildings = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listDomainBuildings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch buildings';
      })

      // Add
      .addCase(addDomainBuilding.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addDomainBuilding.fulfilled, (state, action: PayloadAction<Building>) => {
        state.loading = false;
        state.currentBuilding = action.payload;
        state.buildings.unshift(action.payload);
        state.totalCount += 1;
      })
      .addCase(addDomainBuilding.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to add building';
      })

      // Edit
      .addCase(editDomainBuilding.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editDomainBuilding.fulfilled, (state, action: PayloadAction<Building>) => {
        state.loading = false;
        state.currentBuilding = action.payload;
        const index = state.buildings.findIndex((b) => b.id === action.payload.id);
        if (index !== -1) {
          state.buildings[index] = action.payload;
        }
      })
      .addCase(editDomainBuilding.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to edit building';
      })

      // Remove
      .addCase(removeDomainBuilding.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeDomainBuilding.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.buildings = state.buildings.filter((b) => b.id !== action.payload);
        state.totalCount -= 1;
        if (state.currentBuilding?.id === action.payload) {
          state.currentBuilding = null;
        }
      })
      .addCase(removeDomainBuilding.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to remove building';
      });
  },
});

export const { clearError, clearCurrentBuilding } = domainBuildingSlice.actions;

export default domainBuildingSlice.reducer;