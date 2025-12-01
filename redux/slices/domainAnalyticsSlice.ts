// src/redux/slices/domainAnalyticsSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listAmenities,
  getFinanceSummary,
  getHomeSummary,
  listProperties,
  listBuildings,
  listServices,
  listTenants,
  listLandlords,
  AmenityListResponse,
  FinanceSummaryResponse,
  HomeSummaryResponse,
  PropertyListResponse,
  BuildingListResponse,
  ServiceListResponse,
  TenantListResponse,
  LandlordListResponse,
} from '../actions/domainAnalytics';

interface DomainAnalyticsState {
  amenities: AmenityListResponse | null;
  amenitiesLoading: boolean;
  amenitiesError: string | null;

  financeSummary: FinanceSummaryResponse | null;
  financeSummaryLoading: boolean;
  financeSummaryError: string | null;

  homeSummary: HomeSummaryResponse | null;
  homeSummaryLoading: boolean;
  homeSummaryError: string | null;

  properties: PropertyListResponse | null;
  propertiesLoading: boolean;
  propertiesError: string | null;

  buildings: BuildingListResponse | null;
  buildingsLoading: boolean;
  buildingsError: string | null;

  services: ServiceListResponse | null;
  servicesLoading: boolean;
  servicesError: string | null;

  tenants: TenantListResponse | null;
  tenantsLoading: boolean;
  tenantsError: string | null;

  landlords: LandlordListResponse | null;
  landlordsLoading: boolean;
  landlordsError: string | null;
}

const initialState: DomainAnalyticsState = {
  amenities: null,
  amenitiesLoading: false,
  amenitiesError: null,

  financeSummary: null,
  financeSummaryLoading: false,
  financeSummaryError: null, // Fixed: was `financeSummarySummaryError`

  homeSummary: null,
  homeSummaryLoading: false,
  homeSummaryError: null,

  properties: null,
  propertiesLoading: false,
  propertiesError: null,

  buildings: null,
  buildingsLoading: false,
  buildingsError: null,

  services: null,
  servicesLoading: false,
  servicesError: null,

  tenants: null,
  tenantsLoading: false,
  tenantsError: null,

  landlords: null,
  landlordsLoading: false,
  landlordsError: null,
};

const domainAnalyticsSlice = createSlice({
  name: 'domainAnalytics',
  initialState,
  reducers: {
    clearAmenities: (state) => {
      state.amenities = null;
      state.amenitiesError = null;
    },
    clearFinanceSummary: (state) => {
      state.financeSummary = null;
      state.financeSummaryError = null;
    },
    clearHomeSummary: (state) => {
      state.homeSummary = null;
      state.homeSummaryError = null;
    },
    clearProperties: (state) => {
      state.properties = null;
      state.propertiesError = null;
    },
    clearBuildings: (state) => {
      state.buildings = null;
      state.buildingsError = null;
    },
    clearServices: (state) => {
      state.services = null;
      state.servicesError = null;
    },
    clearTenants: (state) => {
      state.tenants = null;
      state.tenantsError = null;
    },
    clearLandlords: (state) => {
      state.landlords = null;
      state.landlordsError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listAmenities.pending, (state) => {
        state.amenitiesLoading = true;
        state.amenitiesError = null;
      })
      .addCase(listAmenities.fulfilled, (state, action: PayloadAction<AmenityListResponse>) => {
        state.amenitiesLoading = false;
        state.amenities = action.payload;
      })
      .addCase(listAmenities.rejected, (state, action) => {
        state.amenitiesLoading = false;
        state.amenitiesError = action.payload as string;
      });

    builder
      .addCase(getFinanceSummary.pending, (state) => {
        state.financeSummaryLoading = true;
        state.financeSummaryError = null;
      })
      .addCase(getFinanceSummary.fulfilled, (state, action: PayloadAction<FinanceSummaryResponse>) => {
        state.financeSummaryLoading = false;
        state.financeSummary = action.payload;
      })
      .addCase(getFinanceSummary.rejected, (state, action) => {
        state.financeSummaryLoading = false;
        state.financeSummaryError = action.payload as string;
      });

    builder
      .addCase(getHomeSummary.pending, (state) => {
        state.homeSummaryLoading = true;
        state.homeSummaryError = null;
      })
      .addCase(getHomeSummary.fulfilled, (state, action: PayloadAction<HomeSummaryResponse>) => {
        state.homeSummaryLoading = false;
        state.homeSummary = action.payload;
      })
      .addCase(getHomeSummary.rejected, (state, action) => {
        state.homeSummaryLoading = false;
        state.homeSummaryError = action.payload as string;
      });

    builder
      .addCase(listProperties.pending, (state) => {
        state.propertiesLoading = true;
        state.propertiesError = null;
      })
      .addCase(listProperties.fulfilled, (state, action: PayloadAction<PropertyListResponse>) => {
        state.propertiesLoading = false;
        state.properties = action.payload;
      })
      .addCase(listProperties.rejected, (state, action) => {
        state.propertiesLoading = false;
        state.propertiesError = action.payload as string;
      });

    builder
      .addCase(listBuildings.pending, (state) => {
        state.buildingsLoading = true;
        state.buildingsError = null;
      })
      .addCase(listBuildings.fulfilled, (state, action: PayloadAction<BuildingListResponse>) => {
        state.buildingsLoading = false;
        state.buildings = action.payload;
      })
      .addCase(listBuildings.rejected, (state, action) => {
        state.buildingsLoading = false;
        state.buildingsError = action.payload as string;
      });

    builder
      .addCase(listServices.pending, (state) => {
        state.servicesLoading = true;
        state.servicesError = null;
      })
      .addCase(listServices.fulfilled, (state, action: PayloadAction<ServiceListResponse>) => {
        state.servicesLoading = false;
        state.services = action.payload;
      })
      .addCase(listServices.rejected, (state, action) => {
        state.servicesLoading = false;
        state.servicesError = action.payload as string;
      });

    builder
      .addCase(listTenants.pending, (state) => {
        state.tenantsLoading = true;
        state.tenantsError = null;
      })
      .addCase(listTenants.fulfilled, (state, action: PayloadAction<TenantListResponse>) => {
        state.tenantsLoading = false;
        state.tenants = action.payload;
      })
      .addCase(listTenants.rejected, (state, action) => {
        state.tenantsLoading = false;
        state.tenantsError = action.payload as string;
      });

    builder
      .addCase(listLandlords.pending, (state) => {
        state.landlordsLoading = true;
        state.landlordsError = null;
      })
      .addCase(listLandlords.fulfilled, (state, action: PayloadAction<LandlordListResponse>) => {
        state.landlordsLoading = false;
        state.landlords = action.payload;
      })
      .addCase(listLandlords.rejected, (state, action) => {
        state.landlordsLoading = false;
        state.landlordsError = action.payload as string;
      });
  },
});

export const {
  clearAmenities,
  clearFinanceSummary,
  clearHomeSummary,
  clearProperties,
  clearBuildings,
  clearServices,
  clearTenants,
  clearLandlords,
} = domainAnalyticsSlice.actions;

export default domainAnalyticsSlice.reducer;