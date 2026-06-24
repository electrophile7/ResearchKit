import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { matchAPI } from '../../services/api';

export const fetchMatches = createAsyncThunk('matches/fetch', async () => {
  const { data } = await matchAPI.getMatches();
  return data;
});

const matchSlice = createSlice({
  name: 'matches',
  initialState: { list: [], loading: false },
  reducers: {
    addMatch: (state, action) => { state.list.unshift(action.payload); },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMatches.pending, (state) => { state.loading = true; })
      .addCase(fetchMatches.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      });
  },
});

export const { addMatch } = matchSlice.actions;
export default matchSlice.reducer;
