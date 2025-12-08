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
    // List Tenants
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
        state.error = action.payload as string ?? 'Failed to load tenants';
      });

    // Add Tenant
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
        state.error = action.payload as string ?? 'Failed to add tenant';
      });

    // Edit Tenant
    builder
      .addCase(editTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editTenant.fulfilled, (state, action: PayloadAction<Tenant>) => {
        state.loading = false;
        const updatedTenant = action.payload;

        const index = state.tenants.findIndex((t) => t.id === updatedTenant.id);
        if (index !== -1) {
          state.tenants[index] = updatedTenant;
        }

        // Update currentTenant if it's the one being edited
        if (state.currentTenant?.id === updatedTenant.id) {
          state.currentTenant = updatedTenant;
        }
      })
      .addCase(editTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string ?? 'Failed to update tenant';
      });

    // Remove Tenant
    builder
      .addCase(removeTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeTenant.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        const deletedId = action.payload;
        state.tenants = state.tenants.filter((t) => t.id !== deletedId);
        state.count -= 1;

        if (state.currentTenant?.id === deletedId) {
          state.currentTenant = null;
        }
      })
      .addCase(removeTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string ?? 'Failed to remove tenant';
      });

    // Connect Property
    builder
      .addCase(connectPropertyToTenant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(connectPropertyToTenant.fulfilled, (state) => {
        state.loading = false;
        // Optionally refetch tenant or update locally if needed
      })
      .addCase(connectPropertyToTenant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string ?? 'Failed to connect property';
      });

    // Disconnect Property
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
        state.error = action.payload as string ?? 'Failed to disconnect property';
      });
  },
});

export const { clearError, clearCurrentTenant } = tenantSlice.actions;
export default tenantSlice.reducer;