import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import profileReducer from './slices/profileSlice';
import discoveryReducer from './slices/discoverySlice';
import matchReducer from './slices/matchSlice';
import councilReducer from './slices/councilSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    profile: profileReducer,
    discovery: discoveryReducer,
    matches: matchReducer,
    council: councilReducer,
  },
});
