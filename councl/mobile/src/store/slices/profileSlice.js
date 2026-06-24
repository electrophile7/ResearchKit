import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { profileAPI } from '../../services/api';

export const loadMyProfile = createAsyncThunk('profile/loadMe', async () => {
  const { data } = await profileAPI.getMe();
  return data;
});

export const saveBasicInfo = createAsyncThunk('profile/saveBasic', async (data, { rejectWithValue }) => {
  try {
    const res = await profileAPI.saveBasic(data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

export const saveQuestionnaire = createAsyncThunk('profile/saveQuestionnaire', async (data, { rejectWithValue }) => {
  try {
    const res = await profileAPI.saveQuestionnaire(data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

const profileSlice = createSlice({
  name: 'profile',
  initialState: { data: null, loading: false, error: null },
  reducers: {
    updateProfile: (state, action) => {
      state.data = { ...state.data, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadMyProfile.pending, (state) => { state.loading = true; })
      .addCase(loadMyProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(saveBasicInfo.fulfilled, (state, action) => {
        if (!state.data) state.data = {};
        state.data.profile = { ...state.data.profile, ...action.payload };
      });
  },
});

export const { updateProfile } = profileSlice.actions;
export default profileSlice.reducer;
