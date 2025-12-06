import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listHomeServiceProducts,
  addHomeServiceProduct,
  editHomeServiceProduct,
  deleteHomeServiceProduct, // ← Added
  HomeServiceProduct,
  HomeServiceProductListResponse,
  HomeServiceProductResponse,
} from '@/redux/actions/domain/serviceProducts';

interface HomeServiceProductState {
  list: HomeServiceProduct[];
  count: number;
  loading: boolean;
  error: string | null;

  addLoading: boolean;
  addError: string | null;

  editLoading: boolean;
  editError: string | null;

  deleteLoading: boolean;     // ← New
  deleteError: string | null; // ← New
}

const initialState: HomeServiceProductState = {
  list: [],
  count: 0,
  loading: false,
  error: null,
  addLoading: false,
  addError: null,
  editLoading: false,
  editError: null,
  deleteLoading: false,
  deleteError: null,
};

const homeServiceProductSlice = createSlice({
  name: 'homeServiceProduct',
  initialState,
  reducers: {
    clearErrors: (state) => {
      state.error = null;
      state.addError = null;
      state.editError = null;
      state.deleteError = null; // ← Clear delete error too
    },
  },
  extraReducers: (builder) => {
    builder
      // ==================== LIST ====================
      .addCase(listHomeServiceProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listHomeServiceProducts.fulfilled, (state, action: PayloadAction<HomeServiceProductListResponse>) => {
        state.loading = false;
        state.list = action.payload.rows;
        state.count = action.payload.count;
      })
      .addCase(listHomeServiceProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load home service products';
      })

      // ==================== ADD ====================
      .addCase(addHomeServiceProduct.pending, (state) => {
        state.addLoading = true;
        state.addError = null;
      })
      .addCase(addHomeServiceProduct.fulfilled, (state, action: PayloadAction<HomeServiceProductResponse>) => {
        state.addLoading = false;
        state.list.unshift({
          id: action.payload.id,
          propertyId: action.payload.homeServiceId,
          homeServiceId: action.payload.homeServiceId,
          title: action.payload.name,
          name: action.payload.name,
          mediaId: null,
          price: 0,
          domainId: action.payload.domainId,
          status: action.payload.status,
          isDeleted: action.payload.isDeleted,
          createdAt: action.payload.createdAt,
          updatedAt: action.payload.updatedAt,
          media: null,
        });
        state.count += 1;
      })
      .addCase(addHomeServiceProduct.rejected, (state, action) => {
        state.addLoading = false;
        state.addError = action.payload || 'Failed to add home service product';
      })

      // ==================== EDIT ====================
      .addCase(editHomeServiceProduct.pending, (state) => {
        state.editLoading = true;
        state.editError = null;
      })
      .addCase(editHomeServiceProduct.fulfilled, (state, action: PayloadAction<HomeServiceProductResponse>) => {
        state.editLoading = false;
        const index = state.list.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.list[index] = {
            ...state.list[index],
            ...action.payload,
            propertyId: action.payload.homeServiceId,
            homeServiceId: action.payload.homeServiceId,
            name: action.payload.name,
            title: action.payload.name,
          };
        }
      })
      .addCase(editHomeServiceProduct.rejected, (state, action) => {
        state.editLoading = false;
        state.editError = action.payload || 'Failed to edit home service product';
      })

      .addCase(deleteHomeServiceProduct.pending, (state) => {
        state.deleteLoading = true;
        state.deleteError = null;
      })
      .addCase(deleteHomeServiceProduct.fulfilled, (state, action: PayloadAction<HomeServiceProductResponse>) => {
        state.deleteLoading = false;
        state.list = state.list.filter((item) => item.id !== action.payload.id);
        state.count -= 1;
      })
      .addCase(deleteHomeServiceProduct.rejected, (state, action) => {
        state.deleteLoading = false;
        state.deleteError = action.payload || 'Failed to delete home service product';
      });
  },
});

export const { clearErrors } = homeServiceProductSlice.actions;
export default homeServiceProductSlice.reducer;