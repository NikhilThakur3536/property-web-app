import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listHome,
  listAmenities,
  listFinance,
  HomeListData,
  AmenityListData,
  FinanceListData,
} from '../actions/domainHome';


interface HomeState {
  home: HomeListData | null;
  homeLoading: boolean;
  homeError: string | null;

  amenities: AmenityListData | null;
  amenitiesLoading: boolean;
  amenitiesError: string | null;

  finance: FinanceListData | null;
  financeLoading: boolean;
  financeError: string | null;
}

const initialState: HomeState = {
  home: null,
  homeLoading: false,
  homeError: null,

  amenities: null,
  amenitiesLoading: false,
  amenitiesError: null,

  finance: null,
  financeLoading: false,
  financeError: null,
};

const homeSlice = createSlice({
  name: 'domainHome',
  initialState,
  reducers: {
    clearHomeErrors(state) {
      state.homeError = null;
      state.amenitiesError = null;
      state.financeError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listHome.pending, (state) => {
        state.homeLoading = true;
        state.homeError = null;
      })
      .addCase(listHome.fulfilled, (state, action: PayloadAction<HomeListData>) => {
        state.homeLoading = false;
        state.home = action.payload;
      })
      .addCase(listHome.rejected, (state, action) => {
        state.homeLoading = false;
        state.homeError = action.payload ?? 'Unknown error';
      });
    builder
      .addCase(listAmenities.pending, (state) => {
        state.amenitiesLoading = true;
        state.amenitiesError = null;
      })
      .addCase(listAmenities.fulfilled, (state, action: PayloadAction<AmenityListData>) => {
        state.amenitiesLoading = false;
        state.amenities = action.payload;
      })
      .addCase(listAmenities.rejected, (state, action) => {
        state.amenitiesLoading = false;
        state.amenitiesError = action.payload ?? 'Unknown error';
      });
    builder
      .addCase(listFinance.pending, (state) => {
        state.financeLoading = true;
        state.financeError = null;
      })
      .addCase(listFinance.fulfilled, (state, action: PayloadAction<FinanceListData>) => {
        state.financeLoading = false;
        state.finance = action.payload;
      })
      .addCase(listFinance.rejected, (state, action) => {
        state.financeLoading = false;
        state.financeError = action.payload ?? 'Unknown error';
      });
  },
});

export const { clearHomeErrors } = homeSlice.actions;
export default homeSlice.reducer;