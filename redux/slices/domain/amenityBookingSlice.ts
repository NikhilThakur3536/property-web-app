import { createSlice } from '@reduxjs/toolkit';
import {
  getAmenityFixedSlots,
  getBookedAmenitySlots,
  getAvailableAmenitySlots,
} from '@/redux/actions/domain/amenityBooking';
import { AmenitySlot } from '@/redux/actions/domain/amenityBooking';
import type {
  FixedSlotsResponse,
  BookedAmenitySlotsResponse,
  AvailableSlotsResponse,
} from '@/redux/actions/domain/amenityBooking';

export interface AmenitySlotState {
  fixedSlots: FixedSlotsResponse | null;
  bookedSlots: BookedAmenitySlotsResponse | null;
  availableSlots: AvailableSlotsResponse | AmenitySlot[] | null;
  loading: {
    fixed: boolean;
    booked: boolean;
    available: boolean;
  };
  error: {
    fixed: string | null;
    booked: string | null;
    available: string | null;
  };
}

const initialState: AmenitySlotState = {
  fixedSlots: null,
  bookedSlots: null,
  availableSlots: null,
  loading: {
    fixed: false,
    booked: false,
    available: false,
  },
  error: {
    fixed: null,
    booked: null,
    available: null,
  },
};

const amenitySlotSlice = createSlice({
  name: 'amenitySlot',
  initialState,
  reducers: {
    clearAmenitySlotErrors(state) {
      state.error = {
        fixed: null,
        booked: null,
        available: null,
      };
    },
    clearFixedSlots(state) {
      state.fixedSlots = null;
    },
    clearBookedSlots(state) {
      state.bookedSlots = null;
    },
    clearAvailableSlots(state) {
      state.availableSlots = null;
    },
    clearAllSlots(state) {
      state.fixedSlots = null;
      state.bookedSlots = null;
      state.availableSlots = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getAmenityFixedSlots.pending, (state) => {
        state.loading.fixed = true;
        state.error.fixed = null;
      })
      .addCase(getAmenityFixedSlots.fulfilled, (state, action) => {
        state.loading.fixed = false;
        state.fixedSlots = action.payload;
      })
      .addCase(getAmenityFixedSlots.rejected, (state, action) => {
        state.loading.fixed = false;
        state.error.fixed = action.payload ?? 'Failed to load fixed slots';
      });
    builder
      .addCase(getBookedAmenitySlots.pending, (state) => {
        state.loading.booked = true;
        state.error.booked = null;
      })
      .addCase(getBookedAmenitySlots.fulfilled, (state, action) => {
        state.loading.booked = false;
        state.bookedSlots = action.payload;
      })
      .addCase(getBookedAmenitySlots.rejected, (state, action) => {
        state.loading.booked = false;
        state.error.booked = action.payload ?? 'Failed to load booked slots';
      });
    builder
      .addCase(getAvailableAmenitySlots.pending, (state) => {
        state.loading.available = true;
        state.error.available = null;
      })
      .addCase(getAvailableAmenitySlots.fulfilled, (state, action) => {
        state.loading.available = false;
        state.availableSlots = action.payload;
      })
      .addCase(getAvailableAmenitySlots.rejected, (state, action) => {
        state.loading.available = false;
        state.error.available = action.payload ?? 'Failed to load available slots';
      });
  },
});

export const {
  clearAmenitySlotErrors,
  clearFixedSlots,
  clearBookedSlots,
  clearAvailableSlots,
  clearAllSlots,
} = amenitySlotSlice.actions;

export default amenitySlotSlice.reducer;