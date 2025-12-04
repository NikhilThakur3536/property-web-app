import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  uploadMediaSuperAdmin,
  UploadMediaResponse,
  uploadMediaDomain,
  uploadMediaBuildingManager,
  type MediaFile,
} from '@/redux/actions/domain/media';

interface MediaState {
  files: MediaFile[];
  loading: boolean;
  error: string | null;
}

const initialState: MediaState = { files: [], loading: false, error: null };

const mediaSlice = createSlice({
  name: 'media',
  initialState,
  reducers: {
    clearMedia: (state) => {
      state.files = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    [uploadMediaSuperAdmin, uploadMediaDomain, uploadMediaBuildingManager].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.loading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action: PayloadAction<UploadMediaResponse>) => {
          state.loading = false;
          state.files = [...state.files, ...action.payload.files];
        })
        .addCase(thunk.rejected, (state, action) => {
          state.loading = false;
          state.error = action.payload ?? 'Upload failed';
        });
    });
  },
});

export const { clearMedia } = mediaSlice.actions;
export default mediaSlice.reducer;