import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("authToken")||localStorage.getItem("superAdminToken")||localStorage.getItem("domainToken") || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJiNjJhNTRhNC04NjBmLTQ3ODAtODY4Mi0yNWZmMzIxNjJlYzYiLCJpYXQiOjE3NjQ2MTIzMjcsImF1ZCI6WyJ1c2VyIl19.aWIDzLIgWsiKEud1zPrkpwXe8_vRyI3VxyodnT-npKU';
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;