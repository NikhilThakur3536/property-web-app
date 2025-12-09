import {
  createSlice,
  createAsyncThunk,
  PayloadAction,
  SerializedError,
} from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Media {
  id: string;
  type: 'image';
  url: string;
  fileSize: number;
  userType: string;
  createdBy: string;
  domainId: string | null;
  status: 'ACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string;
  name: string;
  firstName:{
    en:string;
    ar?:string;
  }
  lastName:{
    en:string;
    ar?:string;
  }
  email: string;
  phone: string;
  phoneCode: string;
  mediaId: string;
  status: 'ACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  media: Media;
}

export interface ProfileApiResponse {
  data: Profile;
}

export interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
}

export const getProfile = createAsyncThunk<
  Profile,                     
  void,                        
  { rejectValue: string }      
>('profile/get', async (_, { rejectWithValue }) => {
  try {
    const response = await api.post<ProfileApiResponse>('/auth/profile');

    if (!response.data?.data) {
      return rejectWithValue('Failed to fetch profile – no data returned');
    }

    return response.data.data; 
  } catch (err: any) {
    const message =
      err.response?.data?.message ?? err.message ?? 'Network error';
    return rejectWithValue(message);
  }
});


interface ProfileState {
  profile: Profile | null;
  loading: boolean;
  error: string | null;
}

const initialState: ProfileState = {
  profile: null,
  loading: false,
  error: null,
};

const profileSlice = createSlice({
  name: 'domainAuthProfile',
  initialState,
  reducers: {
    clearProfile(state) {
      state.profile = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(
        getProfile.fulfilled,
        (state, action: PayloadAction<Profile>) => {
          state.loading = false;
          state.profile = action.payload;
        }
      )

      .addCase(getProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? action.error.message ?? 'Unknown error';
      });
  },
});

export const { clearProfile } = profileSlice.actions;
export default profileSlice.reducer;