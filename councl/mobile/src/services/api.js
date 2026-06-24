import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = __DEV__ ? 'http://localhost:3000/api' : 'https://api.councl.app/api';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = await AsyncStorage.getItem('refresh_token');
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken: refresh });
        await AsyncStorage.setItem('access_token', data.access);
        original.headers.Authorization = `Bearer ${data.access}`;
        return api(original);
      } catch {
        await AsyncStorage.multiRemove(['access_token', 'refresh_token']);
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  googleSignIn: (idToken) => api.post('/auth/google', { idToken }),
  sendPhoneCode: (phone) => api.post('/auth/phone/send-code', { phone }),
  verifyPhone: (phone, code) => api.post('/auth/phone/verify', { phone, code }),
  registerEmail: (email) => api.post('/auth/email/register', { email }),
};

export const profileAPI = {
  getMe: () => api.get('/profile/me'),
  saveBasic: (data) => api.post('/profile/basic', data),
  saveQuestionnaire: (data) => api.post('/profile/questionnaire', data),
  savePreferences: (data) => api.post('/profile/preferences', data),
  savePrompts: (answers) => api.post('/profile/prompts', { answers }),
  completeProfile: () => api.post('/profile/complete'),
  getPromptsList: () => api.get('/profile/prompts/list'),
  getProfile: (userId) => api.get(`/profile/${userId}`),
  updateStrataOptIn: (allow) => api.put('/profile/strata-opt-in', { allowOutsideStrata: allow }),
};

export const discoveryAPI = {
  getFeed: (page = 0) => api.get(`/discovery/feed?page=${page}`),
};

export const likeAPI = {
  like: (userId) => api.post(`/likes/${userId}`, { action: 'like' }),
  pass: (userId) => api.post(`/likes/${userId}`, { action: 'pass' }),
};

export const matchAPI = {
  getMatches: () => api.get('/matches'),
  unmatch: (matchId) => api.delete(`/matches/${matchId}`),
};

export const messageAPI = {
  getMessages: (matchId, before) => api.get(`/messages/${matchId}${before ? `?before=${before}` : ''}`),
  sendMessage: (matchId, content) => api.post(`/messages/${matchId}`, { content }),
};

export const councilAPI = {
  getMyCouncil: () => api.get('/council/my'),
  inviteMember: (data) => api.post('/council/invite', data),
  respondToInvite: (token, accept) => api.post(`/council/invite/${token}/respond`, { accept }),
  getMemberships: () => api.get('/council/memberships'),
  getCouncilFeed: (councilId, page = 0) => api.get(`/council/${councilId}/feed?page=${page}`),
  nominateCandidate: (councilId, candidateId) => api.post(`/council/${councilId}/like/${candidateId}`),
  getMeeting: () => api.get('/council/meeting'),
  decideMeeting: (candidateId, approve) => api.post(`/council/meeting/${candidateId}/decide`, { approve }),
};

export const mediaAPI = {
  uploadMedia: (formData) => api.post('/media/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deleteMedia: (mediaId) => api.delete(`/media/${mediaId}`),
  reorderMedia: (order) => api.put('/media/reorder', { order }),
};

export default api;
