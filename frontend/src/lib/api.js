import axios from "axios";

export const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function errorMessage(error) {
  const details = error.response?.data?.details;
  if (details) return Object.values(details).flat()[0];
  return error.response?.data?.error ?? "Could not reach the server.";
}
