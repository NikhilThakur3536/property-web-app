import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listTenants,
  addTenant,
  editTenant,
  removeTenant,
  connectPropertyToTenant,
  disconnectPropertyFromTenant,
  Tenant,
  TenantListResponse,
} from '@/redux/actions/domain/tenant';

interface TenantState {
  tenants: Tenant[];
  count: number;
  loading: boolean;
  error: string | null;
  currentTenant: Tenant | null;
}

const initialState: TenantState = {
  tenants: [],
  count: 0,
  loading: false,
  error: null,
  currentTenant: null,
};

const tenantSlice = createSlice({
  name: 'tenant',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCurrentTenant: (state) => {
      state.currentTenant = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listTenants.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listTenants.fulfilled, (state, action: PayloadAction<TenantListResponse>) => {
        state.loading = false;
        state.tenants = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listTenants.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load tenants';
      });

    builder
      .addCase(addTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addTenant.fulfilled, (state, action: PayloadAction<Tenant>) => {
        state.loading = false;
        state.tenants.push(action.payload);
        state.count += 1;
        state.currentTenant = action.payload;
      })
      .addCase(addTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to add tenant';
      });

    builder
      .addCase(editTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editTenant.fulfilled, (state, action: PayloadAction<Tenant>) => {
        state.loading = false;
        const index = state.tenants.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.tenants[index] = action.payload;
        }
        state.currentTenant = action.payload;
      })
      .addCase(editTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to edit tenant';
      });

    builder
      .addCase(removeTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeTenant.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.tenants = state.tenants.filter((t) => t.id !== action.payload);
        state.count -= 1;
        if (state.currentTenant?.id === action.payload) {
          state.currentTenant = null;
        }
      })
      .addCase(removeTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to remove tenant';
      });

    builder
      .addCase(connectPropertyToTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(connectPropertyToTenant.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(connectPropertyToTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to connect property';
      });

    builder
      .addCase(disconnectPropertyFromTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(disconnectPropertyFromTenant.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(disconnectPropertyFromTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to disconnect property';
      });
  },
});

export const { clearError, clearCurrentTenant } = tenantSlice.actions;
export default tenantSlice.reducer;