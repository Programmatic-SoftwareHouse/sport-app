export const CLUB_LOGO_PATH_CHANGED_EVENT = "sports:club-logo-path-changed";
const LAST_LOGO_KEY = "sports_club_logo:last";

const keyForClub = (clubId: string) => `sports_club_logo_path:${clubId}`;

export const readClubLogoPath = (clubId: string | null | undefined): string | null => {
  if (!clubId || typeof window === "undefined") return null;
  const value = localStorage.getItem(keyForClub(clubId));
  return value?.trim() || null;
};

export const writeClubLogoPath = (clubId: string, path: string | null) => {
  if (typeof window === "undefined") return;
  const normalized = path?.trim() || null;
  if (normalized) {
    localStorage.setItem(keyForClub(clubId), normalized);
    localStorage.setItem(LAST_LOGO_KEY, normalized);
  } else {
    localStorage.removeItem(keyForClub(clubId));
  }
  window.dispatchEvent(new CustomEvent(CLUB_LOGO_PATH_CHANGED_EVENT, { detail: { clubId, path: normalized } }));
};

export const readLastClubLogoPath = (): string | null => {
  if (typeof window === "undefined") return null;
  const value = localStorage.getItem(LAST_LOGO_KEY);
  return value?.trim() || null;
};

