import axios from "axios";

const configuredApiUrl =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL
    : "/api";

const api = axios.create({
  baseURL: configuredApiUrl,
  withCredentials: true,
});

// Attach token from localStorage if present (cookie auth also works server-side)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("vc_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Centralized 401 handling — log the user out if the session has expired
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error.config?.url || "";
    const isAuthAttempt =
      reqUrl.includes("/auth/login") ||
      reqUrl.includes("/auth/register") ||
      reqUrl.includes("/auth/reset-password");

    if (error.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem("vc_token");
      localStorage.removeItem("vc_user");
      const publicPaths = ["/", "/login", "/register", "/forgot-password", "/reset-password"];
      const onPublicPath = publicPaths.some(
        (p) =>
          window.location.pathname === p ||
          (p !== "/" && window.location.pathname.startsWith(`${p}/`))
      );
      if (!onPublicPath) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
