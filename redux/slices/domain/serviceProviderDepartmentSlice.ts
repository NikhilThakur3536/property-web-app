import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listServiceProviderDepartments,
  addServiceProviderDepartment,
  editServiceProviderDepartment,
  removeServiceProviderDepartment,
  ServiceProviderDepartment,
  DepartmentListResponse,
} from '@/redux/actions/domain/serviceProviderDepartment';

interface ServiceProviderDepartmentState {
  list: ServiceProviderDepartment[];
  totalCount: number;
  loading: boolean;
  error: string | null;
}

const initialState: ServiceProviderDepartmentState = {
  list: [],
  totalCount: 0,
  loading: false,
  error: null,
};

const serviceProviderDepartmentSlice = createSlice({
  name: 'serviceProviderDepartment',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listServiceProviderDepartments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listServiceProviderDepartments.fulfilled, (state, action: PayloadAction<DepartmentListResponse>) => {
        state.loading = false;
        state.list = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listServiceProviderDepartments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load departments';
      })

      .addCase(addServiceProviderDepartment.fulfilled, (state, action: PayloadAction<ServiceProviderDepartment>) => {
        state.list.unshift(action.payload);
        state.totalCount += 1;
      })

      .addCase(editServiceProviderDepartment.fulfilled, (state, action) => {
        const updated = action.meta.arg; // payload sent
        const index = state.list.findIndex((d) => d.id === updated.serviceProviderDepartmentId);
      })

      .addCase(removeServiceProviderDepartment.fulfilled, (state, action) => {
        const id = action.meta.arg.serviceProviderDepartmentId;
        state.list = state.list.filter((d) => d.id !== id);
        state.totalCount -= 1;
      });
  },
});

export const { clearError } = serviceProviderDepartmentSlice.actions;
export default serviceProviderDepartmentSlice.reducer;