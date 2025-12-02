import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listHomeServiceBookings,
  editHomeServiceBooking,
  BookingListResponse,
  BookingEditResponse,
} from '@/redux/actions/domain/serviceBookings';

interface BookingState {
  list: BookingListResponse | null;
  loadingList: boolean;
  errorList: string | null;

  editedBooking: BookingEditResponse | null;
  loadingEdit: boolean;
  errorEdit: string | null;
}

const initialState: BookingState = {
  list: null,
  loadingList: false,
  errorList: null,

  editedBooking: null,
  loadingEdit: false,
  errorEdit: null,
};

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    clearEditResult(state) {
      state.editedBooking = null;
      state.errorEdit = null;
    },
  },
  extraReducers: (builder) => {
  builder
    .addCase(listHomeServiceBookings.pending, (state) => {
      state.loadingList = true;
      state.errorList = null;
    })
    .addCase(
      listHomeServiceBookings.fulfilled,
      (state, action: PayloadAction<BookingListResponse>) => {
        state.loadingList = false;
        state.list = action.payload;
      }
    )
    .addCase(listHomeServiceBookings.rejected, (state, action) => {
      state.loadingList = false;
      state.errorList = action.payload ?? 'Unknown error';
    });

  builder
    .addCase(editHomeServiceBooking.pending, (state) => {
      state.loadingEdit = true;
      state.errorEdit = null;
    })
    .addCase(
      editHomeServiceBooking.fulfilled,
      (state, action: PayloadAction<BookingEditResponse>) => {
        state.loadingEdit = false;
        state.editedBooking = action.payload;

        if (state.list?.rows) {
          const rows = state.list.rows; 
          const idx = rows.findIndex((r) => r.id === action.payload.id);
          if (idx !== -1) {
            rows[idx] = { ...rows[idx], ...action.payload };
          }
        }
      }
    )
    .addCase(editHomeServiceBooking.rejected, (state, action) => {
      state.loadingEdit = false;
      state.errorEdit = action.payload ?? 'Unknown error';
    });
},
});

export const { clearEditResult } = bookingSlice.actions;
export default bookingSlice.reducer;