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

/** The backend sends error text as { en, ar }; screens expect a plain string. */
function flattenErrorText(data: any) {
  if (!data || typeof data !== "object") return;
  for (const key of ["error", "message"]) {
    const v = data[key];
    if (v && typeof v === "object" && (v.en || v.ar)) data[key] = v.en || v.ar;
  }
}

api.interceptors.response.use(
  (response) => {
    if (response.data?.success === false) flattenErrorText(response.data);
    return response;
  },
  (error) => {
    flattenErrorText(error?.response?.data);
    // Never surface raw "Request failed with status code N" text to users.
    if (error?.response) {
      const d = error.response.data;
      const serverText = typeof d?.error === "string" ? d.error : typeof d?.message === "string" ? d.message : "";
      const status = error.response.status;
      error.message =
        serverText ||
        (status === 409
          ? "This record already exists or conflicts with an existing one."
          : status === 400 || status === 422
            ? "Some values are invalid or already in use. Please check the form and try again."
            : status === 403
              ? "You do not have permission to do this."
              : status === 404
                ? "The requested item was not found."
                : status >= 500
                  ? "Something went wrong on the server. Please try again."
                  : error.message);
    }
    if (
      typeof window !== "undefined" &&
      error?.response?.status === 401 &&
      window.location.pathname !== "/"
    ) {
      // Session is invalid or expired: clear it and go back to login.
      localStorage.removeItem("authToken");
      localStorage.removeItem("superAdminToken");
      localStorage.removeItem("domainToken");
      localStorage.removeItem("userRole");
      window.location.replace("/");
    }
    return Promise.reject(error);
  }
);

export default api;