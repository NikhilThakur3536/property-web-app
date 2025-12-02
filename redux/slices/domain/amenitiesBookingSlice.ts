import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type {
  AmenityBooking,
  AmenityBookingListResponse,
} from '@/redux/actions/domain/amenitiesBooking';
import {
  listAmenityBookings,
  editAmenityBooking,
} from '@/redux/actions/domain/amenitiesBooking';

interface AmenityBookingState {
  bookings: AmenityBooking[];
  count: number;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: AmenityBookingState = {
  bookings: [],
  count: 0,
  loading: false,
  actionLoading: false,
  error: null,
};

const amenityBookingSlice = createSlice({
  name: 'amenityBooking',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listAmenityBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        listAmenityBookings.fulfilled,
        (state, action: PayloadAction<AmenityBookingListResponse>) => {
          state.loading = false;
          state.bookings = action.payload.data.rows;
          state.count = action.payload.data.count;
        }
      )
      .addCase(listAmenityBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load amenity bookings';
      });

    builder
      .addCase(editAmenityBooking.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(
        editAmenityBooking.fulfilled,
        (state, action: PayloadAction<AmenityBooking>) => {
          state.actionLoading = false;
          const index = state.bookings.findIndex((b) => b.id === action.payload.id);
          if (index !== -1) {
            state.bookings[index] = action.payload;
          }
        }
      )
      .addCase(editAmenityBooking.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload ?? 'Failed to edit booking';
      });
  },
});

export const { clearError } = amenityBookingSlice.actions;
export default amenityBookingSlice.reducer;