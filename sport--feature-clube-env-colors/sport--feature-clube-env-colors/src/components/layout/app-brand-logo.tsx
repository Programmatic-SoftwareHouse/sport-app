import { useEffect, useState } from "react";
import { useSessionStore } from "@/app/store";
import { env } from "@/lib/env";
import { CLUB_LOGO_PATH_CHANGED_EVENT, readClubLogoPath, readLastClubLogoPath } from "@/lib/club-logo-preference";
import { cn } from "@/lib/cn";

type AppBrandLogoProps = {
  className?: string;
};

/**
 * Brand mark for dark headers (sidebar top, dashboard hero).
 * Uses `VITE_CLUB_LOGO_URL` when set; otherwise the platform white mark.
 */
export const AppBrandLogo = ({ className }: AppBrandLogoProps) => {
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const [clubLogoPath, setClubLogoPath] = useState<string | null>(() => readClubLogoPath(selectedClubId));

  useEffect(() => {
    setClubLogoPath(readClubLogoPath(selectedClubId));
  }, [selectedClubId]);

  useEffect(() => {
    const onPathChanged = () => setClubLogoPath(readClubLogoPath(selectedClubId));
    window.addEventListener(CLUB_LOGO_PATH_CHANGED_EVENT, onPathChanged);
    return () => window.removeEventListener(CLUB_LOGO_PATH_CHANGED_EVENT, onPathChanged);
  }, [selectedClubId]);

  const src = clubLogoPath ?? readLastClubLogoPath() ?? env.clubLogoUrl ?? "/logo_white.svg";
  const alt = src !== "/logo_white.svg" ? (env.clubName ?? "Club") : "Sports+";

  return (
    <img src={src} alt={alt} className={cn("h-10 w-auto max-w-[200px] shrink-0 object-contain opacity-90", className)} />
  );
};
