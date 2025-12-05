import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  createAdvertisement,
  listAdvertisements,
  editAdvertisement,
  removeAdvertisement,
  Advertisement,
  AdvertisementListResponse,
} from '@/redux/actions/domain/advertisement';

interface AdvertisementState {
  advertisements: Advertisement[];
  totalCount: number;
  loading: boolean;
  creating: boolean;
  updating: boolean;
  deleting: boolean;
  error: string | null;

  currentOffset: number;
  currentLimit: number;
  hasMore: boolean;
}

const initialState: AdvertisementState = {
  advertisements: [],
  totalCount: 0,
  loading: false,
  creating: false,
  updating: false,
  deleting: false,
  error: null,

  currentOffset: 0,
  currentLimit: 20,
  hasMore: true,
};

const advertisementSlice = createSlice({
  name: 'advertisement',
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
    resetAdvertisements(state) {
      state.advertisements = [];
      state.totalCount = 0;
      state.currentOffset = 0;
      state.hasMore = true;
    },
    setPagination(state, action: PayloadAction<{ offset: number; limit: number }>) {
      state.currentOffset = action.payload.offset;
      state.currentLimit = action.payload.limit;
    },
  },
  extraReducers: (builder) => {
    // ==================== CREATE ====================
    builder
      .addCase(createAdvertisement.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createAdvertisement.fulfilled, (state, action) => {
        state.creating = false;
        state.advertisements.unshift(action.payload); // Add to top
        state.totalCount += 1;
      })
      .addCase(createAdvertisement.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload ?? 'Failed to create advertisement';
      });

    // ==================== LIST ====================
    builder
      .addCase(listAdvertisements.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listAdvertisements.fulfilled, (state, action: PayloadAction<AdvertisementListResponse>) => {
        state.loading = false;

        const { count, rows } = action.payload;

        if (state.currentOffset === 0) {
          state.advertisements = rows;
        } else {
          state.advertisements = [...state.advertisements, ...rows];
        }

        state.totalCount = count;
        state.hasMore = state.advertisements.length < count;
      })
      .addCase(listAdvertisements.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load advertisements';
      });

    // ==================== EDIT ====================
    builder
      .addCase(editAdvertisement.pending, (state) => {
        state.updating = true;
        state.error = null;
      })
      .addCase(editAdvertisement.fulfilled, (state, action) => {
        state.updating = false;

        const updatedAd = action.payload;
        const index = state.advertisements.findIndex(ad => ad.id === updatedAd.id);

        if (index !== -1) {
          state.advertisements[index] = updatedAd;
        }
      })
      .addCase(editAdvertisement.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload ?? 'Failed to update advertisement';
      });

    // ==================== REMOVE ====================
    builder
      .addCase(removeAdvertisement.pending, (state) => {
        state.deleting = true;
        state.error = null;
      })
      .addCase(removeAdvertisement.fulfilled, (state, action) => {
        state.deleting = false;

        const { advertisementId } = action.payload;
        state.advertisements = state.advertisements.filter(ad => ad.id !== advertisementId);
        state.totalCount = Math.max(0, state.totalCount - 1);
      })
      .addCase(removeAdvertisement.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload ?? 'Failed to delete advertisement';
      });
  },
});

export const { clearError, resetAdvertisements, setPagination } = advertisementSlice.actions;

export default advertisementSlice.reducer;