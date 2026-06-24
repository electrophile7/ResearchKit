import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { councilAPI } from '../../services/api';

export const fetchMyCouncil = createAsyncThunk('council/fetchMine', async () => {
  const { data } = await councilAPI.getMyCouncil();
  return data;
});

export const fetchMemberships = createAsyncThunk('council/fetchMemberships', async () => {
  const { data } = await councilAPI.getMemberships();
  return data;
});

export const fetchMeeting = createAsyncThunk('council/fetchMeeting', async () => {
  const { data } = await councilAPI.getMeeting();
  return data;
});

export const inviteToCouncil = createAsyncThunk('council/invite', async (inviteData) => {
  const { data } = await councilAPI.inviteMember(inviteData);
  return data;
});

export const nominateCandidate = createAsyncThunk('council/nominate', async ({ councilId, candidateId }) => {
  const { data } = await councilAPI.nominateCandidate(councilId, candidateId);
  return { candidateId, ...data };
});

export const decideMeeting = createAsyncThunk('council/decide', async ({ candidateId, approve }) => {
  const { data } = await councilAPI.decideMeeting(candidateId, approve);
  return { candidateId, ...data };
});

const councilSlice = createSlice({
  name: 'council',
  initialState: {
    myCouncil: null,
    memberships: [],
    meeting: [],
    loading: false,
    meetingLoading: false,
  },
  reducers: {
    addNomination: (state, action) => {
      // Socket push: a new nomination came in for owner
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyCouncil.fulfilled, (state, action) => { state.myCouncil = action.payload; })
      .addCase(fetchMemberships.fulfilled, (state, action) => { state.memberships = action.payload; })
      .addCase(fetchMeeting.pending, (state) => { state.meetingLoading = true; })
      .addCase(fetchMeeting.fulfilled, (state, action) => {
        state.meetingLoading = false;
        state.meeting = action.payload;
      })
      .addCase(decideMeeting.fulfilled, (state, action) => {
        state.meeting = state.meeting.filter(m => m.candidate.userId !== action.payload.candidateId);
      });
  },
});

export const { addNomination } = councilSlice.actions;
export default councilSlice.reducer;
