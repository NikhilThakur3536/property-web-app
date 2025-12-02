import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listCommunityWalls,
  addCommunityWall,
  editCommunityWall,
  removeCommunityWall,
  CommunityWallListResponse,
  CommunityWallResponse,
} from '@/redux/actions/domain/communityWalls';

interface CommunityWallState {
  list: CommunityWallListResponse | null;
  loading: boolean;
  error: string | null;
  addLoading: boolean;
  addError: string | null;
  editLoading: boolean;
  editError: string | null;
  removeLoading: boolean;
  removeError: string | null;
}

const initialState: CommunityWallState = {
  list: null,
  loading: false,
  error: null,
  addLoading: false,
  addError: null,
  editLoading: false,
  editError: null,
  removeLoading: false,
  removeError: null,
};

const communityWallSlice = createSlice({
  name: 'communityWall',
  initialState,
  reducers: {
    clearErrors: (state) => {
      state.error = null;
      state.addError = null;
      state.editError = null;
      state.removeError = null;
    },
    clearList: (state) => {
      state.list = null;
    },
  },
  extraReducers: (builder) => {
    // List
    builder
      .addCase(listCommunityWalls.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listCommunityWalls.fulfilled, (state, action: PayloadAction<CommunityWallListResponse>) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(listCommunityWalls.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch community walls';
      });

    // Add
    builder
      .addCase(addCommunityWall.pending, (state) => {
        state.addLoading = true;
        state.addError = null;
      })
      .addCase(addCommunityWall.fulfilled, (state, action: PayloadAction<CommunityWallResponse>) => {
        state.addLoading = false;
        if (state.list) {
          state.list.rows = [action.payload, ...state.list.rows];
          state.list.count += 1;
        }
      })
      .addCase(addCommunityWall.rejected, (state, action) => {
        state.addLoading = false;
        state.addError = action.payload || 'Failed to add community wall';
      });

    // Edit
    builder
      .addCase(editCommunityWall.pending, (state) => {
        state.editLoading = true;
        state.editError = null;
      })
      .addCase(editCommunityWall.fulfilled, (state, action: PayloadAction<CommunityWallResponse>) => {
        state.editLoading = false;
        if (state.list) {
          state.list.rows = state.list.rows.map((item) =>
            item.id === action.payload.id ? action.payload : item
          );
        }
      })
      .addCase(editCommunityWall.rejected, (state, action) => {
        state.editLoading = false;
        state.editError = action.payload || 'Failed to edit community wall';
      });

    // Remove
    builder
      .addCase(removeCommunityWall.pending, (state) => {
        state.removeLoading = true;
        state.removeError = null;
      })
      .addCase(removeCommunityWall.fulfilled, (state, action: PayloadAction<string>) => {
        state.removeLoading = false;
        if (state.list) {
          state.list.rows = state.list.rows.filter((item) => item.id !== action.payload);
          state.list.count -= 1;
        }
      })
      .addCase(removeCommunityWall.rejected, (state, action) => {
        state.removeLoading = false;
        state.removeError = action.payload || 'Failed to remove community wall';
      });
  },
});

export const { clearErrors, clearList } = communityWallSlice.actions;
export default communityWallSlice.reducer;