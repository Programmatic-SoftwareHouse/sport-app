import { create } from "zustand";
import { env } from "@/lib/env";

type SessionState = {
  token: string | null;
  selectedClubId: string | null;
  selectedSportId: string | null;
  selectedGroupId: string | null;
  sidebarOpen: boolean;
  setToken: (token: string | null) => void;
  setSelectedClubId: (clubId: string | null) => void;
  setSelectedSportId: (sportId: string | null) => void;
  setSelectedGroupId: (groupId: string | null) => void;
  clearTenantSelection: () => void;
  clearGroupMode: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
};

const readInitialClubId = (): string | null => {
  if (env.clubId) return env.clubId;
  return typeof window !== "undefined" ? localStorage.getItem("sports_club_id") : null;
};

const readInitialSportId = (): string | null => {
  if (env.sportId) return env.sportId;
  return typeof window !== "undefined" ? localStorage.getItem("sports_sport_id") : null;
};

export const useSessionStore = create<SessionState>((set) => ({
  token: typeof window !== "undefined" ? localStorage.getItem("sports_token") : null,
  selectedClubId: readInitialClubId(),
  selectedSportId: readInitialSportId(),
  selectedGroupId: typeof window !== "undefined" ? localStorage.getItem("sports_group_id") : null,
  sidebarOpen: false,
  setToken: (token) => set({ token }),
  setSelectedClubId: (clubId) => {
    if (env.clubId) {
      return;
    }
    if (clubId) {
      localStorage.setItem("sports_club_id", clubId);
    } else {
      localStorage.removeItem("sports_club_id");
    }
    set({ selectedClubId: clubId });
  },
  setSelectedSportId: (sportId) => {
    if (env.sportId) {
      return;
    }
    if (sportId) {
      localStorage.setItem("sports_sport_id", sportId);
    } else {
      localStorage.removeItem("sports_sport_id");
    }
    set({ selectedSportId: sportId });
  },
  setSelectedGroupId: (groupId) => {
    if (groupId) {
      localStorage.setItem("sports_group_id", groupId);
    } else {
      localStorage.removeItem("sports_group_id");
    }
    set({ selectedGroupId: groupId });
  },
  clearGroupMode: () => {
    localStorage.removeItem("sports_group_id");
    set({ selectedGroupId: null });
  },
  clearTenantSelection: () => {
    if (env.clubId) {
      if (env.sportId) {
        localStorage.setItem("sports_sport_id", env.sportId);
      } else {
        localStorage.removeItem("sports_sport_id");
      }
      localStorage.setItem("sports_club_id", env.clubId);
      set({ selectedClubId: env.clubId, selectedSportId: env.sportId ?? null });
      return;
    }
    localStorage.removeItem("sports_club_id");
    localStorage.removeItem("sports_sport_id");
    localStorage.removeItem("sports_group_id");
    set({ selectedClubId: null, selectedSportId: null, selectedGroupId: null });
  },
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));
