import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Your PC's local network IP — phone must be on same WiFi
const LOCAL_IP = '192.168.100.64';

// Dev: web uses localhost, Android emulator uses 10.0.2.2
// Production APK: uses local IP for testing (change to deployed server URL later)
const DEV_URL = Platform.OS === 'web' ? 'http://localhost:3000' : 'http://10.0.2.2:3000';
const BASE_URL = __DEV__ ? DEV_URL : `http://${LOCAL_IP}:3000`;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('auth_token');
      // Auth context will detect this and redirect to login
    }
    return Promise.reject(error);
  }
);

export default api;
export { BASE_URL };
