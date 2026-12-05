import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const GATEWAY_URL = process.env.GATEWAY_URL || 'https://carpool-penalty-dragster.ngrok-free.dev';

export const resolveGatewayUrl = () => GATEWAY_URL;

export const getBaseUrl = () => `${resolveGatewayUrl()}/api/v1`;

const apiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
    'ngrok-skip-browser-warning': 'true',
  },
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = getBaseUrl();
  return config;
});

// Interceptor đính kèm JWT Bearer token và X-User-Id hoặc X-Guest-Session-Id vào mỗi request
apiClient.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('customer_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const userStr = await AsyncStorage.getItem('customer_user');
    let hasUserId = false;
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user?.id) {
        config.headers['X-User-Id'] = user.id;
        hasUserId = true;
      }
    }
    if (!hasUserId) {
      const guestId = await AsyncStorage.getItem('customer_guest_session_id');
      if (guestId) {
        config.headers['X-Guest-Session-Id'] = guestId;
      }
    }
  } catch (_) {}
  return config;
});

let unauthorizedHandler = null;

export const setOnUnauthorized = (handler) => {
  unauthorizedHandler = handler;
};

// Interceptor xử lý lỗi 401 (hết hạn token)
apiClient.interceptors.response.use(
  (res) => {
    if (res.data && res.data.status >= 400) {
      const err = new Error(res.data.message || res.data.error || 'Yêu cầu thất bại');
      err.response = res;
      err.status = res.data.status;
      return Promise.reject(err);
    }
    return res.data;
  },
  async (err) => {
    if (err.response?.status === 401 || err.response?.data?.status === 401) {
      await AsyncStorage.removeItem('customer_token');
      await AsyncStorage.removeItem('customer_user');
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(err);
  }
);

export default apiClient;
