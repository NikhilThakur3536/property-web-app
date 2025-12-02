import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listProperties,
  addProperty,
  editProperty,
  removeProperty,
  Property,
  PropertyListData,
} from '@/redux/actions/domain/property';

interface PropertyState {
  properties: Property[];
  totalCount: number;

  loading: boolean;
  error: string | null;

  adding: boolean;
  addError: string | null;

  editing: boolean;
  editError: string | null;

  removing: boolean;
  removeError: string | null;
  removeSuccess: boolean;
}

const initialState: PropertyState = {
  properties: [],
  totalCount: 0,
  loading: false,
  error: null,
  adding: false,
  addError: null,
  editing: false,
  editError: null,
  removing: false,
  removeError: null,
  removeSuccess: false,
};

const propertySlice = createSlice({
  name: 'property',
  initialState,
  reducers: {
    clearErrors: (state) => {
      state.error = null;
      state.addError = null;
      state.editError = null;
      state.removeError = null;
    },
    clearRemoveSuccess: (state) => {
      state.removeSuccess = false;
    },
    resetPropertyState: () => initialState,
  },
  extraReducers: (builder) => {
    // === LIST ===
    builder
      .addCase(listProperties.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listProperties.fulfilled, (state, action: PayloadAction<PropertyListData>) => {
        state.loading = false;
        state.properties = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listProperties.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Failed to load properties';
      });

    // === ADD ===
    builder
      .addCase(addProperty.pending, (state) => {
        state.adding = true;
        state.addError = null;
      })
      .addCase(addProperty.fulfilled, (state, action: PayloadAction<Property>) => {
        state.adding = false;
        state.properties.unshift(action.payload);
        state.totalCount += 1;
      })
      .addCase(addProperty.rejected, (state, action) => {
        state.adding = false;
        state.addError = action.payload ?? 'Failed to add property';
      });

    // === EDIT ===
    builder
      .addCase(editProperty.pending, (state) => {
        state.editing = true;
        state.editError = null;
      })
      .addCase(editProperty.fulfilled, (state, action: PayloadAction<Property>) => {
        state.editing = false;
        const index = state.properties.findIndex((p) => p.id === action.payload.id);
        if (index !== -1) {
          state.properties[index] = action.payload;
        }
      })
      .addCase(editProperty.rejected, (state, action) => {
        state.editing = false;
        state.editError = action.payload ?? 'Failed to update property';
      });

    // === REMOVE ===
    builder
      .addCase(removeProperty.pending, (state) => {
        state.removing = true;
        state.removeError = null;
        state.removeSuccess = false;
      })
      .addCase(removeProperty.fulfilled, (state, action: PayloadAction<string>) => {
        state.removing = false;
        state.properties = state.properties.filter((p) => p.id !== action.payload);
        state.totalCount = Math.max(0, state.totalCount - 1);
        state.removeSuccess = true;
      })
      .addCase(removeProperty.rejected, (state, action) => {
        state.removing = false;
        state.removeError = action.payload ?? 'Failed to delete property';
        state.removeSuccess = false;
      });
  },
});

export const { clearErrors, clearRemoveSuccess, resetPropertyState } = propertySlice.actions;
export default propertySlice.reducer;