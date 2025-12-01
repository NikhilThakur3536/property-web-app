import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface DomainUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneCode: string;
  mediaId: string | null;
  status: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface DomainAuthResponse {
  token: string;
  expiresAt: string | null;
  user: DomainUser;
}

interface DomainAuthState {
  token: string | null;
  user: DomainUser | null;
  loading: boolean;
  error: string | null;
}

const initialState: DomainAuthState = {
  token: null,
  user: null,
  loading: false,
  error: null,
};

export const domainLogin = createAsyncThunk(
  "domainAuth/domainLogin",
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await axios.post<DomainAuthResponse>(
        `${API_BASE_URL}/domain/auth/login`,
        payload
      );
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

const domainAuthSlice = createSlice({
  name: "domainAuth",
  initialState,
  reducers: {
    domainLogout: (state) => {
      state.token = null;
      state.user = null;
      state.error = null;
    },
    setDomainCredentials: (
      state,
      action: PayloadAction<{ token: string; user: DomainUser }>
    ) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(domainLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(domainLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(domainLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { domainLogout, setDomainCredentials } = domainAuthSlice.actions;
export default domainAuthSlice.reducer;