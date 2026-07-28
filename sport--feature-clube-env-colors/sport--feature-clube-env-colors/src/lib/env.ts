import { resolveChatsHubUrl } from "@/lib/chats-hub-url";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";

const trimEnv = (value: string | undefined) => value?.trim() || null;

export const env = {
  apiBaseUrl,
  chatsHubUrl: resolveChatsHubUrl(apiBaseUrl, import.meta.env.VITE_CHATS_HUB_URL),
  /** UI primary brand color (CSS `--color-primary`). */
  colorPrimary: trimEnv(import.meta.env.VITE_COLOR_PRIMARY) ?? "#00338d",
  /** UI secondary/accent brand color (CSS `--color-secondary`). */
  colorSecondary: trimEnv(import.meta.env.VITE_COLOR_SECONDARY) ?? "#da1a2e",
  /** When set, the app uses this club only (no UI to change workspace). */
  clubId: trimEnv(import.meta.env.VITE_CLUB_ID),
  /** Optional; if omitted with a fixed club, the first active sport is chosen automatically. */
  sportId: trimEnv(import.meta.env.VITE_SPORT_ID),
  /** Display name for the fixed club (sidebar, breadcrumbs); falls back to API if unset. */
  clubName: trimEnv(import.meta.env.VITE_CLUB_NAME),
  /** Public folder path for club logo image (e.g. `/club-logo.png`). */
  clubLogoUrl: trimEnv(import.meta.env.VITE_CLUB_LOGO_URL),
};
