import { createSlice } from '@reduxjs/toolkit';
import {
  listReportPriorities,
  addReportPriority,
  editReportPriority,
  removeReportPriority,
} from '@/redux/actions/domain/reportPriority';

export interface ReportPriorityName {
  en: string;
  ar?: string;
}

export interface ReportPriority {
  id: string;
  name: ReportPriorityName;
  domainId: string;
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportPriorityListResponse {
  count: number;
  rows: ReportPriority[];
}

interface ReportPriorityState {
  list: ReportPriorityListResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: ReportPriorityState = {
  list: null,
  loading: false,
  error: null,
};

const reportPrioritySlice = createSlice({
  name: 'reportPriority',
  initialState,
  reducers: {
    clearReportPriorityError: (state) => {
      state.error = null;
    },
    clearReportPriorityList: (state) => {
      state.list = null;
    },
  },
  extraReducers: (builder) => {
    // === List ===
    builder.addCase(listReportPriorities.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(listReportPriorities.fulfilled, (state, action) => {
      state.loading = false;
      state.list = action.payload;
    });
    builder.addCase(listReportPriorities.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // === Add ===
    builder.addCase(addReportPriority.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(addReportPriority.fulfilled, (state, action) => {
      state.loading = false;
      if (state.list) {
        state.list.rows.unshift(action.payload);
        state.list.count += 1;
      } else {
        state.list = { count: 1, rows: [action.payload] };
      }
    });
    builder.addCase(addReportPriority.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // === Edit ===
    builder.addCase(editReportPriority.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(editReportPriority.fulfilled, (state, action) => {
      state.loading = false;
      if (state.list) {
        const index = state.list.rows.findIndex((item) => item.id === action.payload.id);
        if (index !== -1) {
          state.list.rows[index] = action.payload;
        }
      }
    });
    builder.addCase(editReportPriority.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // === Remove ===
    builder.addCase(removeReportPriority.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(removeReportPriority.fulfilled, (state, action) => {
      state.loading = false;
      if (state.list) {
        state.list.rows = state.list.rows.filter((item) => item.id !== action.payload);
        state.list.count -= 1;
      }
    });
    builder.addCase(removeReportPriority.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
  },
});

export const { clearReportPriorityError, clearReportPriorityList } = reportPrioritySlice.actions;
export default reportPrioritySlice.reducer;