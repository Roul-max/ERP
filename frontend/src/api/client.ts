import axios, { AxiosInstance } from 'axios';

export const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '')
  .trim()
  .replace(/\/$/, '');

const client: AxiosInstance = axios.create({
  baseURL: API_ORIGIN ? `${API_ORIGIN}/api/v1` : '/api/v1',
  withCredentials: true, // send httpOnly refresh token cookie
});

let requestCount = 0;

const showLoading = () => {
  if (requestCount === 0) window.dispatchEvent(new CustomEvent('ui-loading', { detail: true }));
  requestCount++;
};

const hideLoading = () => {
  requestCount = Math.max(0, requestCount - 1);
  if (requestCount === 0) window.dispatchEvent(new CustomEvent('ui-loading', { detail: false }));
};

const showError = (message: string) =>
  window.dispatchEvent(new CustomEvent('ui-error', { detail: message }));

client.interceptors.request.use(
  (config) => {
    const silent = (config as any).ui?.silent === true;
    if (!silent) {
      showLoading();
      (config as any).__uiLoadingShown = true;
    }
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => {
    if ((error?.config as any)?.__uiLoadingShown) hideLoading();
    return Promise.reject(error);
  }
);

// Track whether a refresh is already in flight to avoid loops
let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

const processQueue = (token: string) => {
  refreshQueue.forEach((cb) => cb(token));
  refreshQueue = [];
};

client.interceptors.response.use(
  (response) => {
    if ((response.config as any).__uiLoadingShown) hideLoading();
    return response;
  },
  async (error) => {
    if ((error?.config as any)?.__uiLoadingShown) hideLoading();

    const originalRequest = error.config;
    const status = error.response?.status;

    // Attempt token refresh on 401, but not for auth endpoints themselves
    if (
      status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Queue this request until refresh completes
        return new Promise((resolve) => {
          refreshQueue.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(client(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await client.post('/auth/refresh');
        const newToken = data.token;
        localStorage.setItem('token', newToken);
        processQueue(newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return client(originalRequest);
      } catch {
        // Refresh failed — clear session and redirect to login
        localStorage.removeItem('token');
        refreshQueue = [];
        window.dispatchEvent(new CustomEvent('auth:logout'));
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';

    // Don't show error toast for silent requests or auth redirects
    const silent = (originalRequest as any).ui?.silent === true;
    if (!silent && status !== 401) showError(message);

    return Promise.reject(error);
  }
);

export default client;
