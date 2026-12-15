import axios from "axios";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("sp_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export const errMsg = (e: unknown): string =>
  axios.isAxiosError(e)
    ? e.response?.data?.message ?? (e.code === "ERR_NETWORK" ? "Cannot reach the server. Is the backend running?" : e.message)
    : String(e);
