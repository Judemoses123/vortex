import axios, { AxiosError, AxiosInstance, AxiosResponse } from "axios";

const api: AxiosInstance = axios.create({
  baseURL: "https://vortex-videos.duckdns.org/api",
  // baseURL: "http://localhost:8080/api",
  withCredentials: true,
  // Remove the global Content-Type header
});

api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} → ${config.url}`);

    // Set Content-Type to JSON only if not already set and not FormData
    if (!config.headers['Content-Type'] && !(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    }

    // If it's FormData, delete Content-Type so axios sets it with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    if (error.response) {
      console.error(
        `[API ERROR] ${error.response.status}:`,
        error.response.data
      );
    } else {
      console.error(`[API ERROR]:`, error.message);
    }
    return Promise.reject(error);
  }
);

export const get = async <T>(url: string, config = {}) => {
  const response = await api.get<T>(url, config);
  return response.data;
};

export const post = async <T>(url: string, data?: any, config = {}) => {
  const response = await api.post<T>(url, data, config);
  return response.data;
};

export const put = async <T>(url: string, data?: any, config = {}) => {
  const response = await api.put<T>(url, data, config);
  return response.data;
};

export const del = async <T>(url: string, config = {}) => {
  const response = await api.delete<T>(url, config);
  return response.data;
};

export const AuthAPI = {
  signup: (data: { name: string; emailId: string; password: string }) =>
    post("/auth/signup", data),

  login: (data: { emailId: string; password: string }) =>
    post("/auth/login", data),

  logout: () => post("/auth/logout"),

  getUser: () => get("/auth/getUser"),
};

export default api;