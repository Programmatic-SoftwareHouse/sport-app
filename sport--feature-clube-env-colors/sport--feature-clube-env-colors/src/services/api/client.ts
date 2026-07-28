import axios from "axios";
import { env } from "@/lib/env";
import { useSessionStore } from "@/app/store";

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
  const clubId = useSessionStore.getState().selectedClubId ?? localStorage.getItem("sports_club_id");
  const sportId = useSessionStore.getState().selectedSportId ?? localStorage.getItem("sports_sport_id");
  const groupId = useSessionStore.getState().selectedGroupId ?? localStorage.getItem("sports_group_id");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (clubId) {
    config.headers["X-Club-Id"] = clubId;
  }
  if (sportId) {
    config.headers["X-Sport-Id"] = sportId;
  }
  if (groupId) {
    config.headers["X-Group-Id"] = groupId;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useSessionStore.getState().setToken(null);
      localStorage.removeItem("sports_token");
    }
    return Promise.reject(error);
  },
);
