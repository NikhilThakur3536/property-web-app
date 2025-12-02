import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  loginUser,
  getProfile,
  editProfile,
  verifyOtp,
  forgotPassword,
  resetPassword,
} from "../actions/auth";

interface User {
  id?: string;
  firstName?: { en?: string; ar?: string };
  lastName?: { en?: string; ar?: string };
  email?: string;
  phoneNumber?: string;
  homeAddress?: any;
  deliveryAddress?: any;
  status?: string;
  [key: string]: any;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  success: boolean;
}

const initialState: AuthState = {
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("authToken") : null,
  loading: false,
  error: null,
  success: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      localStorage.removeItem("authToken");
    },
  },
  extraReducers: (builder) => {
    builder

      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(loginUser.fulfilled, (state, action: PayloadAction<any>) => {
        const { token, user } = action.payload;

        state.loading = false;
        state.user = user;
        state.token = token;
        state.success = true;

        localStorage.setItem("authToken", token);
      })
      .addCase(loginUser.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload?.message || "Login failed";
        state.success = false;
      })

      .addCase(getProfile.pending, (state) => {
        state.loading = true;
      })
      .addCase(getProfile.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(getProfile.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload?.message || "Failed to fetch profile";
      })

      .addCase(editProfile.pending, (state) => {
        state.loading = true;
      })
      .addCase(editProfile.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        state.user = { ...state.user, ...action.payload.data };
        state.success = true;
      })
      .addCase(editProfile.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload?.message || "Edit failed";
      })

      .addCase(verifyOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(verifyOtp.fulfilled, (state, action: PayloadAction<any>) => {
        const { token, user } = action.payload; 

        state.loading = false;
        state.user = user;
        state.token = token;
        state.success = true;

        localStorage.setItem("authToken", token);
      })
      .addCase(verifyOtp.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload?.message || "Invalid OTP";
        state.success = false;
      })

      .addCase(forgotPassword.pending, (state) => {
        state.loading = true;
        state.success = false;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(forgotPassword.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload?.message || "Failed to send reset link";
      })

      .addCase(resetPassword.pending, (state) => {
        state.loading = true;
        state.success = false;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(resetPassword.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload?.message || "Failed to reset password";
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;