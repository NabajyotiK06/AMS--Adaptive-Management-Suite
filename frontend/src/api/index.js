import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const BASE_URL = API_URL.replace('/api', '');

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// EMS-specific API
export const emsApi = axios.create({
  baseURL: `${API_URL}/ems`,
  withCredentials: true,
});

// HMS-specific API
export const hmsApi = axios.create({
  baseURL: `${API_URL}/hms`,
  withCredentials: true,
});

// Request interceptors (token injection if needed)
[emsApi, hmsApi].forEach(instance => {
  instance.interceptors.response.use(
    (res) => res,
    (err) => {
      return Promise.reject(err);
    }
  );
});

export default api;
