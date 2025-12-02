import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

export interface Name {
  en: string;
  ar:string;
}

export interface CommunityWall {
  id: string;
  name: Name;
  description?: Name;
  userId: string;
  domainId: string;
  communityType: 'EVENT' | 'ANNOUNCEMENT' | 'NEWS_LETTER';
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityWallListResponse {
  count: number;
  rows: CommunityWall[];
}

export interface CommunityWallResponse {
  id: string;
  name: Name;
  description?: Name;
  userId: string;
  domainId: string;
  communityType: 'EVENT' | 'ANNOUNCEMENT' | 'NEWS_LETTER';
  status: 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// List Community Walls
export const listCommunityWalls = createAsyncThunk<
  CommunityWallListResponse,
  { limit?: number; offset?: number,searchKey?: string},
  { rejectValue: string }
>('communityWall/list', async (params, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<CommunityWallListResponse>>(
      'domain/communityWall/list',
      params
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to fetch community walls');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Add Community Wall
export const addCommunityWall = createAsyncThunk<
  CommunityWallResponse,
  {
    buildingId:string;
    name: Name;
    communityType: 'EVENT' | 'ANNOUNCEMENT' | 'NEWS_LETTER';
    description?: Name;
  },
  { rejectValue: string }
>('communityWall/add', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<CommunityWallResponse>>(
      'domain/communityWall/add',
      data
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to add community wall');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Edit Community Wall
export const editCommunityWall = createAsyncThunk<
  CommunityWallResponse,
  {
    communityWallId: string;
    name?: Name;
    description?: Name;
    communityType?: 'EVENT' | 'ANNOUNCEMENT' | 'NEWS_LETTER';
  },
  { rejectValue: string }
>('communityWall/edit', async (data, { rejectWithValue }) => {
  try {
    const { communityWallId, ...payload } = data;
    const response = await api.post<ApiResponse<CommunityWallResponse>>(
      'domain/communityWall/edit',
      { communityWallId, ...payload }
    );

    if (!response.data.success || !response.data.data) {
      return rejectWithValue(response.data.message || 'Failed to edit community wall');
    }

    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});

// Remove Community Wall
export const removeCommunityWall = createAsyncThunk<
  string,
  { communityWallId: string },
  { rejectValue: string }
>('communityWall/remove', async ({ communityWallId }, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<null>>(
      'domain/communityWall/remove',
      { communityWallId }
    );

    if (!response.data.success) {
      return rejectWithValue(response.data.message || 'Failed to remove community wall');
    }

    return communityWallId;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message || 'Network error');
  }
});