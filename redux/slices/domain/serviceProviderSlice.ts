import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listServiceProviders,
  addServiceProvider,
  editServiceProvider,
  removeServiceProvider,
  ServiceProvider,
  ServiceProviderListResponse,
} from '@/redux/actions/domain/serviceProvider';

interface ServiceProviderState {
  list: ServiceProvider[];
  count: number;
  loading: boolean;
  error: string | null;
  addLoading: boolean;
  addError: string | null;
  editLoading: boolean;
  editError: string | null;
  removeLoading: boolean;
  removeError: string | null;
}

const initialState: ServiceProviderState = {
  list: [],
  count: 0,
  loading: false,
  error: null,
  addLoading: false,
  addError: null,
  editLoading: false,
  editError: null,
  removeLoading: false,
  removeError: null,
};

const serviceProviderSlice = createSlice({
  name: 'serviceProvider',
  initialState,
  reducers: {
    clearErrors: (state) => {
      state.error = null;
      state.addError = null;
      state.editError = null;
      state.removeError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listServiceProviders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listServiceProviders.fulfilled, (state, action: PayloadAction<ServiceProviderListResponse>) => {
        state.loading = false;
        state.list = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listServiceProviders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load service providers';
      })
      .addCase(addServiceProvider.pending, (state) => {
        state.addLoading = true;
        state.addError = null;
      })
      .addCase(addServiceProvider.fulfilled, (state, action) => {
        state.addLoading = false;
        state.list.unshift(action.payload);
        state.count += 1;
      })
      .addCase(addServiceProvider.rejected, (state, action) => {
        state.addLoading = false;
        state.addError = action.payload || 'Failed to add service provider';
      })
      .addCase(editServiceProvider.pending, (state) => {
        state.editLoading = true;
        state.editError = null;
      })
      .addCase(editServiceProvider.fulfilled, (state, action) => {
        state.editLoading = false;
        const index = state.list.findIndex((sp) => sp.id === action.payload.id);
        if (index !== -1) {
          state.list[index] = { ...state.list[index], ...action.payload };
        }
      })
      .addCase(editServiceProvider.rejected, (state, action) => {
        state.editLoading = false;
        state.editError = action.payload || 'Failed to edit service provider';
      })
      .addCase(removeServiceProvider.pending, (state) => {
        state.removeLoading = true;
        state.removeError = null;
      })
      .addCase(removeServiceProvider.fulfilled, (state, action) => {
        state.removeLoading = false;
        state.list = state.list.filter((sp) => sp.id !== action.payload);
        state.count -= 1;
      })
      .addCase(removeServiceProvider.rejected, (state, action) => {
        state.removeLoading = false;
        state.removeError = action.payload || 'Failed to remove service provider';
      });
  },
});

export const { clearErrors } = serviceProviderSlice.actions;
export default serviceProviderSlice.reducer;