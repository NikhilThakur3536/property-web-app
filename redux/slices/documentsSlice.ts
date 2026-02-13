import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "@/lib/axiosInstance";

interface DocumentName {
  en: string;
  ar: string;
}

interface DocumentDescription {
  en: string;
  ar: string;
}

interface Document {
  id: string;
  name: DocumentName;
  type: string;
  description: DocumentDescription;
  isFrontRequired: boolean;
  isBackRequired: boolean;
  isRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

interface DocumentListApiResponse {
  data: {
    rows: Document[];
    total: number;
  };
}

interface DocumentState {
  documents: Document[];
  totalDocuments: number;
  loading: boolean;
  error: string | null;
}

const initialState: DocumentState = {
  documents: [],
  totalDocuments: 0,
  loading: false,
  error: null,
};

export const listDocuments = createAsyncThunk(
  "domainDocument/listDocuments",
  async (
    params: {
      searchKey?: string;
      offset?: number;
      limit?: number;
    } = {},
    { rejectWithValue, getState }
  ) => {
    try {

      const res = await api.post<DocumentListApiResponse>(`document/list`, params);

      return {
        rows: res.data.data?.rows ?? [],
        total: res.data.data?.total ?? 0,
      };
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const addDocument = createAsyncThunk(
  "domainDocument/addDocument",
  async (
    payload: {
      name: DocumentName;
      type: string;
      description: DocumentDescription;
      isFrontRequired: boolean;
      isBackRequired: boolean;
      isRequired: boolean;
    },
    { rejectWithValue }
  ) => {
    try {
      const res = await api.post<{ data: Document }>("/document/add", payload);
      return res.data.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const editDocument = createAsyncThunk(
  "domainDocument/editDocument",
  async (
    payload: {
      documentid: string;
      name?: DocumentName;
      description?: DocumentDescription;
      isFrontRequired?: boolean;
      isBackRequired?: boolean;
      isRequired?: boolean;
    },
    { rejectWithValue }
  ) => {
    try {
      const res = await api.post<{ data: Document }>("/document/edit", payload);
      return res.data.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const removeDocument = createAsyncThunk(
  "domainDocument/removeDocument",
  async (documentId: string, { rejectWithValue }) => {
    try {
      await api.post(`document/remove`, { documentId });
      return documentId;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

const documentSlice = createSlice({
  name: "domainDocument",
  initialState,
  reducers: {
    clearDocumentError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listDocuments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listDocuments.fulfilled, (state, action) => {
        state.loading = false;
        state.documents = action.payload.rows;
        state.totalDocuments = action.payload.total;
      })
      .addCase(listDocuments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(addDocument.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addDocument.fulfilled, (state, action) => {
        state.loading = false;
        state.documents.unshift(action.payload);
        state.totalDocuments += 1;
      })
      .addCase(addDocument.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(editDocument.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(editDocument.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.documents.findIndex((doc) => doc.id === action.payload.id);
        if (index !== -1) {
          state.documents[index] = action.payload;
        }
      })
      .addCase(editDocument.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(removeDocument.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeDocument.fulfilled, (state, action) => {
        state.loading = false;
        state.documents = state.documents.filter((doc) => doc.id !== action.payload);
        state.totalDocuments = Math.max(0, state.totalDocuments - 1);
      })
      .addCase(removeDocument.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearDocumentError } = documentSlice.actions;
export default documentSlice.reducer;