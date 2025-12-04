import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface MediaFile {
  id: string;
  type: 'image' | 'video' | 'document';
  url: string;
  fileSize: number;
  userType: string;
  createdBy: string;
  domainId: string;
}

export interface UploadMediaResponse {
  message: string;
  files: MediaFile[];
}

export const uploadMediaSuperAdmin = createAsyncThunk<
  UploadMediaResponse,
  { files: File[]; domainId: string },
  { rejectValue: string }
>('media/upload/superadmin', async ({ files }, { rejectWithValue }) => {
  try {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));

    const response = await api.post<UploadMediaResponse>(
      `/superAdmin/media/upload`,
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );

    return response.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Upload failed (SuperAdmin)'
    );
  }
});

export const uploadMediaDomain = createAsyncThunk<
  UploadMediaResponse,
  { files: File[] },
  { rejectValue: string }
>('media/upload/admin', async ({ files }, { rejectWithValue }) => {
  try {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));

    const response = await api.post<UploadMediaResponse>(
      '/domain/media/upload',
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );

    return response.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Upload failed (Admin)'
    );
  }
});

export const uploadMediaBuildingManager = createAsyncThunk<
  UploadMediaResponse,
  { files: File[] },
  { rejectValue: string }
>('media/upload/tenant', async ({ files }, { rejectWithValue }) => {
  try {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));

    const response = await api.post<UploadMediaResponse>(
      '/buildingManager/media/upload',
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );

    return response.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || error.message || 'Upload failed (Tenant)'
    );
  }
});