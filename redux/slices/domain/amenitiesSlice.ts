import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { listAmenities, addAmenity, editAmenity, removeAmenity, Amenity, AmenityListResponse} from '@/redux/actions/domain/amenities';

interface AmenityState {
  amenities: Amenity[];
  count: number;
  loading: boolean;
  error: string | null;
}

const initialState: AmenityState = {
  amenities: [],
  count: 0,
  loading: false,
  error: null,
};

const amenitySlice = createSlice({
  name: 'amenity',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // List Amenities
    builder
      .addCase(listAmenities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listAmenities.fulfilled, (state, action: PayloadAction<AmenityListResponse>) => {
        state.loading = false;
        state.amenities = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listAmenities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Add Amenity
    builder
      .addCase(addAmenity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addAmenity.fulfilled, (state, action: PayloadAction<Amenity>) => {
        state.loading = false;
        state.amenities.push(action.payload);
        state.count += 1;
      })
      .addCase(addAmenity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Edit Amenity
    builder
      .addCase(editAmenity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editAmenity.fulfilled, (state, action: PayloadAction<Amenity>) => {
        state.loading = false;
        const index = state.amenities.findIndex((a) => a.id === action.payload.id);
        if (index !== -1) {
          state.amenities[index] = action.payload;
        }
      })
      .addCase(editAmenity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Remove Amenity
    builder
      .addCase(removeAmenity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeAmenity.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.amenities = state.amenities.filter((a) => a.id !== action.payload);
        state.count -= 1;
      })
      .addCase(removeAmenity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = amenitySlice.actions;
export default amenitySlice.reducer;