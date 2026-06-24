import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { discoveryAPI, likeAPI } from '../../services/api';

export const fetchFeed = createAsyncThunk('discovery/fetch', async (page = 0) => {
  const { data } = await discoveryAPI.getFeed(page);
  return { ...data, page };
});

export const likeProfile = createAsyncThunk('discovery/like', async (userId) => {
  const { data } = await likeAPI.like(userId);
  return { userId, ...data };
});

export const passProfile = createAsyncThunk('discovery/pass', async (userId) => {
  await likeAPI.pass(userId);
  return userId;
});

const discoverySlice = createSlice({
  name: 'discovery',
  initialState: {
    profiles: [],
    currentIndex: 0,
    loading: false,
    page: 0,
    hasMore: true,
    lastMatch: null,
  },
  reducers: {
    clearLastMatch: (state) => { state.lastMatch = null; },
    advanceIndex: (state) => { state.currentIndex += 1; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeed.pending, (state) => { state.loading = true; })
      .addCase(fetchFeed.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.page === 0) {
          state.profiles = action.payload.profiles;
          state.currentIndex = 0;
        } else {
          state.profiles = [...state.profiles, ...action.payload.profiles];
        }
        state.page = action.payload.page;
        state.hasMore = action.payload.hasMore;
      })
      .addCase(likeProfile.fulfilled, (state, action) => {
        state.currentIndex += 1;
        if (action.payload.matched) {
          state.lastMatch = { matchId: action.payload.matchId, userId: action.payload.userId };
        }
        // Fetch more when near end
      })
      .addCase(passProfile.fulfilled, (state) => {
        state.currentIndex += 1;
      });
  },
});

export const { clearLastMatch, advanceIndex } = discoverySlice.actions;
export default discoverySlice.reducer;
