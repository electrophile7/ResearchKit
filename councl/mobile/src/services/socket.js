import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOCKET_URL = __DEV__ ? 'http://localhost:3000' : 'https://api.councl.app';

let socket = null;

export async function connectSocket() {
  const token = await AsyncStorage.getItem('access_token');
  if (!token) return;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
  });

  socket.on('connect_error', err => console.warn('Socket error:', err.message));
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
