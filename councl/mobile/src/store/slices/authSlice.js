import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI } from '../../services/api';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const signInWithGoogle = createAsyncThunk('auth/google', async (_, { rejectWithValue }) => {
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    const { idToken } = await GoogleSignin.getTokens();
    const { data } = await authAPI.googleSignIn(idToken);
    await AsyncStorage.setItem('access_token', data.access);
    await AsyncStorage.setItem('refresh_token', data.refresh);
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const sendPhoneCode = createAsyncThunk('auth/sendPhone', async (phone, { rejectWithValue }) => {
  try {
    await authAPI.sendPhoneCode(phone);
    return phone;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || err.message);
  }
});

export const verifyPhoneCode = createAsyncThunk('auth/verifyPhone', async ({ phone, code }, { rejectWithValue }) => {
  try {
    const { data } = await authAPI.verifyPhone(phone, code);
    await AsyncStorage.setItem('access_token', data.access);
    await AsyncStorage.setItem('refresh_token', data.refresh);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Invalid code');
  }
});

export const registerEmail = createAsyncThunk('auth/email', async (email, { rejectWithValue }) => {
  try {
    await authAPI.registerEmail(email);
    return email;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || err.message);
  }
});

export const restoreSession = createAsyncThunk('auth/restore', async () => {
  const token = await AsyncStorage.getItem('access_token');
  return { hasToken: !!token };
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    isAuthenticated: false,
    isProfileComplete: false,
    loading: false,
    error: null,
    pendingPhone: null,
    pendingEmail: null,
    sessionRestored: false,
  },
  reducers: {
    setProfileComplete: (state, action) => { state.isProfileComplete = action.payload; },
    clearError: (state) => { state.error = null; },
    signOut: (state) => {
      state.isAuthenticated = false;
      state.isProfileComplete = false;
      AsyncStorage.multiRemove(['access_token', 'refresh_token']);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.sessionRestored = true;
        state.isAuthenticated = action.payload.hasToken;
      })
      .addCase(signInWithGoogle.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(signInWithGoogle.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.isProfileComplete = action.payload.isProfileComplete;
      })
      .addCase(signInWithGoogle.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(sendPhoneCode.pending, (state) => { state.loading = true; })
      .addCase(sendPhoneCode.fulfilled, (state, action) => {
        state.loading = false;
        state.pendingPhone = action.payload;
      })
      .addCase(sendPhoneCode.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(verifyPhoneCode.pending, (state) => { state.loading = true; })
      .addCase(verifyPhoneCode.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.isProfileComplete = action.payload.isProfileComplete;
        state.pendingPhone = null;
      })
      .addCase(verifyPhoneCode.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerEmail.fulfilled, (state, action) => {
        state.pendingEmail = action.payload;
      });
  },
});

export const { setProfileComplete, clearError, signOut } = authSlice.actions;
export default authSlice.reducer;
