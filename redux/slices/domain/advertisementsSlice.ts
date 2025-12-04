import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  createAdvertisement,
  listAdvertisements,
  Advertisement,
  AdvertisementListResponse,
} from '@/redux/actions/domain/advertisement'; 

interface AdvertisementState {
  advertisements: Advertisement[];
  totalCount: number;
  loading: boolean;
  creating: boolean;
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
    builder
      .addCase(createAdvertisement.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createAdvertisement.fulfilled, (state, action) => {
        state.creating = false;
        state.advertisements.unshift(action.payload);
        state.totalCount += 1;
      })
      .addCase(createAdvertisement.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || 'Failed to create advertisement';
      });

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
        state.error = action.payload || 'Failed to load advertisements';
      });
  },
});

export const { clearError, resetAdvertisements, setPagination } = advertisementSlice.actions;

export default advertisementSlice.reducer;