import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, withCredentials: true });
const publicAuth = ['/auth/login', '/auth/register', '/auth/refresh'];

export function connectAuth({ getToken, setSession, onExpired }) {
  let refreshPromise;

  function refresh() {
    // Share one network request and one session update across all waiting callers.
    if (!refreshPromise) {
      refreshPromise = api.post('/auth/refresh').then(({ data }) => {
        setSession(data.data);
      }).finally(() => { refreshPromise = undefined; });
    }
    return refreshPromise;
  }

  const requestId = api.interceptors.request.use((config) => {
    const token = getToken();
    if (token && !publicAuth.includes(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
      config.sentToken = token;
    }
    return config;
  });

  const responseId = api.interceptors.response.use(undefined, async (error) => {
    const config = error.config;
    if (error.response?.status !== 401 || !config || config.retried ||
        !config.sentToken || !getToken() || publicAuth.includes(config.url)) throw error;

    config.retried = true;
    try {
      // A late 401 may belong to a request sent before another request completed rotation.
      if (config.sentToken === getToken()) await refresh();
    } catch (refreshError) {
      onExpired();
      throw refreshError;
    }
    return api(config);
  });

  return {
    refresh,
    disconnect() {
      api.interceptors.request.eject(requestId);
      api.interceptors.response.eject(responseId);
    },
  };
}

export const apiMessage = (error) => error.response?.data?.message || error.message;
export default api;
