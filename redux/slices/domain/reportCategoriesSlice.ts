import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  listReportCategories,
  addReportCategory,
  editReportCategory,
  removeReportCategory,
} from '@/redux/actions/domain/reportCategories';

export interface ReportCategoryName {
  en: string;
  ar?: string;
}

export interface ReportCategory {
  id: string;
  name: ReportCategoryName;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportCategoryListResponse {
  count: number;
  rows: ReportCategory[];
}

export interface ReportCategoryState {
  categories: ReportCategory[];
  totalCount: number;
  loading: {
    list: boolean;
    add: boolean;
    edit: boolean;
    remove: boolean;
  };
  error: {
    list: string | null;
    add: string | null;
    edit: string | null;
    remove: string | null;
  };
}

const initialState: ReportCategoryState = {
  categories: [],
  totalCount: 0,
  loading: { list: false, add: false, edit: false, remove: false },
  error: { list: null, add: null, edit: null, remove: null },
};

const reportCategorySlice = createSlice({
  name: 'reportCategory',
  initialState,
  reducers: {
    clearErrors: (state) => {
      state.error = { list: null, add: null, edit: null, remove: null };
    },
    clearListError: (state) => {
      state.error.list = null;
    },
    clearAddError: (state) => {
      state.error.add = null;
    },
    clearEditError: (state) => {
      state.error.edit = null;
    },
    clearRemoveError: (state) => {
      state.error.remove = null;
    },
  },
  extraReducers: (builder) => {
    // ── LIST ──
    builder
      .addCase(listReportCategories.pending, (state) => {
        state.loading.list = true;
        state.error.list = null;
      })
      .addCase(listReportCategories.fulfilled, (state, action: PayloadAction<ReportCategoryListResponse>) => {
        state.loading.list = false;
        state.categories = action.payload.rows;
        state.totalCount = action.payload.count;
      })
      .addCase(listReportCategories.rejected, (state, action) => {
        state.loading.list = false;
        state.error.list = action.payload ?? 'Failed to load report categories';
      });

    // ── ADD ──
    builder
      .addCase(addReportCategory.pending, (state) => {
        state.loading.add = true;
        state.error.add = null;
      })
      .addCase(addReportCategory.fulfilled, (state, action: PayloadAction<ReportCategory>) => {
        state.loading.add = false;
        state.categories.unshift(action.payload);
        state.totalCount += 1;
      })
      .addCase(addReportCategory.rejected, (state, action) => {
        state.loading.add = false;
        state.error.add = action.payload ?? 'Failed to add report category';
      });

    // ── EDIT ──
    builder
      .addCase(editReportCategory.pending, (state) => {
        state.loading.edit = true;
        state.error.edit = null;
      })
      .addCase(editReportCategory.fulfilled, (state, action: PayloadAction<ReportCategory>) => {
        state.loading.edit = false;
        const index = state.categories.findIndex((c) => c.id === action.payload.id);
        if (index > -1) {
          state.categories[index] = action.payload;
        }
      })
      .addCase(editReportCategory.rejected, (state, action) => {
        state.loading.edit = false;
        state.error.edit = action.payload ?? 'Failed to edit report category';
      });

    // ── REMOVE ──
    builder
      .addCase(removeReportCategory.pending, (state) => {
        state.loading.remove = true;
        state.error.remove = null;
      })
      .addCase(removeReportCategory.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading.remove = false;
        state.categories = state.categories.filter((c) => c.id !== action.payload);
        state.totalCount -= 1;
      })
      .addCase(removeReportCategory.rejected, (state, action) => {
        state.loading.remove = false;
        state.error.remove = action.payload ?? 'Failed to remove report category';
      });
  },
});

// Export actions
export const {
  clearErrors,
  clearListError,
  clearAddError,
  clearEditError,
  clearRemoveError,
} = reportCategorySlice.actions;

export default reportCategorySlice.reducer;