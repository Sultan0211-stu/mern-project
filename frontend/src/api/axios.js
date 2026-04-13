import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Only force-redirect on 401 for protected item routes, NOT for /auth/me
    // AuthContext handles /auth/me failures itself
    const url = error.config?.url || "";
    const is401 = error.response?.status === 401;
    const isAuthMe = url.includes("/auth/me");

    if (is401 && !isAuthMe) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
