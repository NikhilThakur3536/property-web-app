import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listHomeServices,
  addHomeService,
  editHomeService,
  removeHomeService,
  HomeServiceListResponse,
  HomeServiceResponse,
} from '@/redux/actions/domain/homeService';

interface HomeServiceState {
  list: HomeServiceListResponse | null;
  loading: boolean;
  error: string | null;
  addSuccess: boolean;
  editSuccess: boolean;
  removeSuccess: boolean;
}

const initialState: HomeServiceState = {
  list: null,
  loading: false,
  error: null,
  addSuccess: false,
  editSuccess: false,
  removeSuccess: false,
};

const homeServiceSlice = createSlice({
  name: 'homeService',
  initialState,
  reducers: {
    clearMessages: (state) => {
      state.addSuccess = false;
      state.editSuccess = false;
      state.removeSuccess = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // List
    builder
      .addCase(listHomeServices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listHomeServices.fulfilled, (state, action: PayloadAction<HomeServiceListResponse>) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(listHomeServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load home services';
      });

    // Add
    builder
      .addCase(addHomeService.pending, (state) => {
        state.loading = true;
        state.addSuccess = false;
        state.error = null;
      })
      .addCase(addHomeService.fulfilled, (state, action: PayloadAction<HomeServiceResponse>) => {
        state.loading = false;
        state.addSuccess = true;
        if (state.list) {
          state.list.rows.unshift({
            ...action.payload,
            media: null,
          });
          state.list.count += 1;
        }
      })
      .addCase(addHomeService.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to add home service';
      });

    // Edit
    builder
      .addCase(editHomeService.pending, (state) => {
        state.loading = true;
        state.editSuccess = false;
        state.error = null;
      })
      .addCase(editHomeService.fulfilled, (state, action: PayloadAction<HomeServiceResponse>) => {
        state.loading = false;
        state.editSuccess = true;
        if (state.list) {
          const index = state.list.rows.findIndex((item) => item.id === action.payload.id);
          if (index !== -1) {
            state.list.rows[index] = {
              ...state.list.rows[index],
              ...action.payload,
              media: state.list.rows[index].media,
            };
          }
        }
      })
      .addCase(editHomeService.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to edit home service';
      });

    // Remove
    builder
      .addCase(removeHomeService.pending, (state) => {
        state.loading = true;
        state.removeSuccess = false;
        state.error = null;
      })
      .addCase(removeHomeService.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.removeSuccess = true;
        if (state.list) {
          state.list.rows = state.list.rows.filter((item) => item.id !== action.payload);
          state.list.count -= 1;
        }
      })
      .addCase(removeHomeService.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to remove home service';
      });
  },
});

export const { clearMessages } = homeServiceSlice.actions;
export default homeServiceSlice.reducer;