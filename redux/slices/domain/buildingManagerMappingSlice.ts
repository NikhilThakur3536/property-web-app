import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listBuildingManagerMappings,
  addBuildingManagerMapping,
  editBuildingManagerMapping,
  removeBuildingManagerMapping,
  BuildingManagerMapping,
  BuildingManagerMappingListResponse,
} from '@/redux/actions/domain/buildingMapping';

interface BuildingManagerMappingState {
  mappings: BuildingManagerMapping[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  actionLoading: boolean;
}

const initialState: BuildingManagerMappingState = {
  mappings: [],
  totalCount: 0,
  loading: false,
  error: null,
  actionLoading: false,
};

const buildingManagerMappingSlice = createSlice({
  name: 'buildingManagerMapping',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetMappings: (state) => {
      state.mappings = [];
      state.totalCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listBuildingManagerMappings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        listBuildingManagerMappings.fulfilled,
        (state, action: PayloadAction<BuildingManagerMappingListResponse>) => {
          state.loading = false;
          state.mappings = action.payload.rows;
          state.totalCount = action.payload.count;
        }
      )
      .addCase(listBuildingManagerMappings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Failed to fetch mappings';
      });

    builder
      .addCase(addBuildingManagerMapping.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(addBuildingManagerMapping.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.mappings.unshift(action.payload);
        state.totalCount += 1;
      })
      .addCase(addBuildingManagerMapping.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to add mapping';
      });

    builder
      .addCase(editBuildingManagerMapping.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(editBuildingManagerMapping.fulfilled, (state, action) => {
        state.actionLoading = false;
        const index = state.mappings.findIndex((m) => m.id === action.payload.id);
        if (index !== -1) {
          state.mappings[index] = action.payload;
        }
      })
      .addCase(editBuildingManagerMapping.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to edit mapping';
      });

    builder
      .addCase(removeBuildingManagerMapping.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(removeBuildingManagerMapping.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.mappings = state.mappings.filter((m) => m.id !== action.payload);
        state.totalCount -= 1;
      })
      .addCase(removeBuildingManagerMapping.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to remove mapping';
      });
  },
});

export const { clearError, resetMappings } = buildingManagerMappingSlice.actions;
export default buildingManagerMappingSlice.reducer;