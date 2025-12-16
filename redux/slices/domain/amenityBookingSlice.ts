import { createSlice } from '@reduxjs/toolkit';
import {
  addAmenitySlot,
  listAmenitySlots,
  removeAmenitySlot,
  getBookedAmenitySlots,
  getAvailableAmenitySlots,
  BookedAmenityBooking, // Import this for correct typing
} from '@/redux/actions/domain/amenityBooking';

export interface AmenitySlot {
  id: string;
  status: string;
  isDeleted: boolean;
  amenityId: string;
  date: string;
  startTime: string;
  endTime: string;
  domainId: string;
  updatedAt: string;
  createdAt: string;
}

interface AmenitySlotState {
  slots: AmenitySlot[];
  availableSlots: AmenitySlot[];
  bookedSlots: BookedAmenityBooking[]; // Changed to correct type with user info

  loading: {
    add: boolean;
    list: boolean;
    remove: boolean;
    available: boolean;
    booked: boolean;
  };

  error: {
    add: string | null;
    list: string | null;
    remove: string | null;
    available: string | null;
    booked: string | null;
  };

  lastAction: {
    addedSlotId: string | null;
    removedSlotId: string | null;
  };
}

const initialState: AmenitySlotState = {
  slots: [],
  availableSlots: [],
  bookedSlots: [],

  loading: {
    add: false,
    list: false,
    remove: false,
    available: false,
    booked: false,
  },

  error: {
    add: null,
    list: null,
    remove: null,
    available: null,
    booked: null,
  },

  lastAction: {
    addedSlotId: null,
    removedSlotId: null,
  },
};

const amenitySlotSlice = createSlice({
  name: 'amenitySlot',
  initialState,
  reducers: {
    clearAmenitySlotErrors(state) {
      state.error = {
        add: null,
        list: null,
        remove: null,
        available: null,
        booked: null,
      };
    },

    clearLastAction(state) {
      state.lastAction = { addedSlotId: null, removedSlotId: null };
    },

    clearAvailableSlots(state) {
      state.availableSlots = [];
    },

    clearBookedSlots(state) {
      state.bookedSlots = [];
    },

    clearAllSlots(state) {
      state.slots = [];
      state.availableSlots = [];
      state.bookedSlots = [];
    },
  },

  extraReducers: (builder) => {
    // addAmenitySlot
    builder
      .addCase(addAmenitySlot.pending, (state) => {
        state.loading.add = true;
        state.error.add = null;
      })
      .addCase(addAmenitySlot.fulfilled, (state, action) => {
        state.loading.add = false;
        state.lastAction.addedSlotId = action.payload.id;
        state.slots.push(action.payload);
      })
      .addCase(addAmenitySlot.rejected, (state, action) => {
        state.loading.add = false;
        state.error.add = action.payload ?? 'Failed to add slot';
      });

    // listAmenitySlots
    builder
      .addCase(listAmenitySlots.pending, (state) => {
        state.loading.list = true;
        state.error.list = null;
      })
      .addCase(listAmenitySlots.fulfilled, (state, action) => {
        state.loading.list = false;
        state.slots = action.payload.rows;
      })
      .addCase(listAmenitySlots.rejected, (state, action) => {
        state.loading.list = false;
        state.error.list = action.payload ?? 'Failed to load slots';
      });

    // removeAmenitySlot
    builder
      .addCase(removeAmenitySlot.pending, (state) => {
        state.loading.remove = true;
        state.error.remove = null;
      })
      .addCase(removeAmenitySlot.fulfilled, (state, action) => {
        state.loading.remove = false;
        const removedId = action.meta.arg.amenitySlotId;
        state.lastAction.removedSlotId = removedId;
        state.slots = state.slots.filter((slot) => slot.id !== removedId);
      })
      .addCase(removeAmenitySlot.rejected, (state, action) => {
        state.loading.remove = false;
        state.error.remove = action.payload ?? 'Failed to remove slot';
      });
    builder
      .addCase(getBookedAmenitySlots.pending, (state) => {
        state.loading.booked = true;
        state.error.booked = null;
      })
      .addCase(getBookedAmenitySlots.fulfilled, (state, action) => {
        state.loading.booked = false;
        state.bookedSlots = action.payload.rows; // rows contains BookedAmenityBooking[]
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
        state.availableSlots = action.payload; // Direct array of AmenitySlot
      })
      .addCase(getAvailableAmenitySlots.rejected, (state, action) => {
        state.loading.available = false;
        state.error.available = action.payload ?? 'Failed to load available slots';
      });
  },
});

export const {
  clearAmenitySlotErrors,
  clearLastAction,
  clearAvailableSlots,
  clearBookedSlots,
  clearAllSlots,
} = amenitySlotSlice.actions;

export default amenitySlotSlice.reducer;