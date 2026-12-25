import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

// All calls go to /api/... on the SAME origin (port 3001). Next.js forwards them to the backend.
export const api = axios.create({ baseURL: "/api", withCredentials: true });

// If many requests fail at the same time, we only refresh ONCE and they all wait for it.
let refreshPromise: Promise<unknown> | null = null;

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ code?: string }>) => {
    const original = error.config as RetryConfig | undefined;
    const code = error.response?.data?.code;

    // Only one case needs a refresh: the 15 minute access token ran out.
    const tokenExpired = error.response?.status === 401 && code === "TOKEN_EXPIRED";
    if (!original || !tokenExpired || original._retried) {
      return Promise.reject(error);
    }
    original._retried = true;

    try {
      if (!refreshPromise) {
        refreshPromise = axios.post("/api/auth/refresh").finally(() => {
          refreshPromise = null;
        });
      }
      await refreshPromise;
      return api(original); // try the original request again, now with a fresh cookie
    } catch (refreshError) {
      const refreshCode = (refreshError as AxiosError<{ code?: string }>).response?.data?.code;

      // Another tab refreshed a moment ago, so the cookie is already fresh. Just retry.
      if (refreshCode === "REFRESH_RACE") {
        return api(original);
      }

      // Session is really over. Go to the login page.
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
      return Promise.reject(refreshError);
    }
  }
);
