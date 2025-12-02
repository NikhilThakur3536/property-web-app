import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import api from "@/lib/axiosInstance";
import type { RootState } from "../store";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (
    payload: { email: string; password: string },
    { getState, rejectWithValue }
  ) => {
    const state = getState() as RootState;
    const role = state.role.role;

    if (!role) {
      return rejectWithValue("Please select a role");
    }

    try {
      let endpoint = "";

      if (role === "admin") {
        endpoint = "domain/auth/login"; 
      } else if (role === "buildingManager") {
        endpoint = "buildingManager/auth/login";
      }

      const res = await axios.post(`${API_BASE_URL}${endpoint}`, payload);
      return { ...res.data, role };
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const getProfile = createAsyncThunk(
  "auth/getProfile",
  async (_, { getState, rejectWithValue }) => {
    const state = getState() as RootState;
    const role = state.role.role;

    const endpoint =
      role === "admin"
        ? "/domain/auth/profile"
        : "/buildingManager/auth/profile";

    try {
      const response = await api.post(endpoint);
      if (!response.data.success) {
        return rejectWithValue(response.data.message || "Failed to fetch profile");
      }
      return response.data.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const editProfile = createAsyncThunk(
  "auth/editProfile",
  async (
    payload: { firstName?: { en: string; ar?: string }; phoneNumber?: string },
    { getState, rejectWithValue }
  ) => {
    const state = getState() as RootState;
    const role = state.role.role;

    const endpoint =
      role === "admin"
        ? "/domain/auth/profile/edit"
        : "/buildingManager/auth/profile/edit";

    try {
      const response = await api.post(endpoint, payload);
      if (!response.data.success) {
        return rejectWithValue(response.data.message || "Failed to update profile");
      }
      return response.data.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const verifyOtp = createAsyncThunk(
  "auth/verifyOtp",
  async (
    payload: { email: string; domainId: string; otp: string },
    { getState, rejectWithValue }
  ) => {
    const state = getState() as RootState;
    const role = state.role.role;

    const endpoint =
      role === "admin"
        ? "/domain/auth/verify"
        : "/buildingManager/auth/verify";

    try {
      const res = await axios.post(`${API_BASE_URL}${endpoint}`, payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async (payload: { email: string; domainId: string }, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/user/auth/forgot-password`, payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (payload: { password: string }, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/user/auth/reset-password`, payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);