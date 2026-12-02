import { createSlice } from '@reduxjs/toolkit';
import {
  compareMoveOut,
  getChecklist,
  getInventorySettings,
  listChecklists,
  listInventoryTemplates,
  listUnitItems,
  updateInventorySettings,
  Checklist,
  InventorySettings,
  InventoryTemplate,
  MasterItem,
} from '@/redux/actions/domain/inventory';

interface InventoryState {
  settings: InventorySettings | null;
  settingsLoading: boolean;
  checklists: Checklist[];
  checklistCount: number;
  checklistsLoading: boolean;
  checklist: Checklist | null;
  checklistLoading: boolean;
  templates: InventoryTemplate[];
  templatesLoading: boolean;
  unitItems: MasterItem[];
  unitItemsLoading: boolean;
  comparison: any | null;
  comparisonLoading: boolean;
  error: string | null;
}

const initialState: InventoryState = {
  settings: null,
  settingsLoading: false,
  checklists: [],
  checklistCount: 0,
  checklistsLoading: false,
  checklist: null,
  checklistLoading: false,
  templates: [],
  templatesLoading: false,
  unitItems: [],
  unitItemsLoading: false,
  comparison: null,
  comparisonLoading: false,
  error: null,
};

const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    clearInventoryError: (state) => {
      state.error = null;
    },
    clearUnitItems: (state) => {
      state.unitItems = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getInventorySettings.pending, (s) => {
        s.settingsLoading = true;
      })
      .addCase(getInventorySettings.fulfilled, (s, a) => {
        s.settingsLoading = false;
        s.settings = a.payload;
      })
      .addCase(getInventorySettings.rejected, (s, a) => {
        s.settingsLoading = false;
        s.error = a.payload || 'Failed to load inventory settings';
      })
      .addCase(updateInventorySettings.fulfilled, (s, a) => {
        if (a.payload && typeof a.payload === 'object') s.settings = { ...s.settings, ...a.payload };
      })

      .addCase(listChecklists.pending, (s) => {
        s.checklistsLoading = true;
      })
      .addCase(listChecklists.fulfilled, (s, a) => {
        s.checklistsLoading = false;
        s.checklists = a.payload?.rows ?? [];
        s.checklistCount = a.payload?.count ?? 0;
      })
      .addCase(listChecklists.rejected, (s, a) => {
        s.checklistsLoading = false;
        s.error = a.payload || 'Failed to load checklists';
      })

      .addCase(getChecklist.pending, (s) => {
        s.checklistLoading = true;
      })
      .addCase(getChecklist.fulfilled, (s, a) => {
        s.checklistLoading = false;
        s.checklist = a.payload;
      })
      .addCase(getChecklist.rejected, (s, a) => {
        s.checklistLoading = false;
        s.error = a.payload || 'Failed to load checklist';
      })

      .addCase(listInventoryTemplates.pending, (s) => {
        s.templatesLoading = true;
      })
      .addCase(listInventoryTemplates.fulfilled, (s, a) => {
        s.templatesLoading = false;
        s.templates = a.payload?.rows ?? [];
      })
      .addCase(listInventoryTemplates.rejected, (s, a) => {
        s.templatesLoading = false;
        s.error = a.payload || 'Failed to load templates';
      })

      .addCase(listUnitItems.pending, (s) => {
        s.unitItemsLoading = true;
      })
      .addCase(listUnitItems.fulfilled, (s, a) => {
        s.unitItemsLoading = false;
        s.unitItems = Array.isArray(a.payload) ? a.payload : a.payload?.rows ?? [];
      })
      .addCase(listUnitItems.rejected, (s, a) => {
        s.unitItemsLoading = false;
        s.error = a.payload || 'Failed to load unit inventory';
      })

      .addCase(compareMoveOut.pending, (s) => {
        s.comparisonLoading = true;
        s.comparison = null;
      })
      .addCase(compareMoveOut.fulfilled, (s, a) => {
        s.comparisonLoading = false;
        s.comparison = a.payload;
      })
      .addCase(compareMoveOut.rejected, (s, a) => {
        s.comparisonLoading = false;
        s.error = a.payload || 'Failed to load comparison';
      });
  },
});

export const { clearInventoryError, clearUnitItems } = inventorySlice.actions;
export default inventorySlice.reducer;
