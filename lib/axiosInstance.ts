import axios from "axios";
import { getRolePrefix } from "./role";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const prefix = getRolePrefix();

    if (config.url) {
      config.url = `${prefix}${config.url.startsWith("/") ? "" : "/"}${config.url}`;
    }

    if (typeof window !== "undefined") {
      const token =
        localStorage.getItem("authToken") ||
        localStorage.getItem("superAdminToken") ||
        localStorage.getItem("domainToken") ||
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xample";

      if (token && token !== "null") {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;