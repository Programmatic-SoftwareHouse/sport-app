import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useSessionStore } from "@/app/store";
import { env } from "@/lib/env";
import { CLUB_LOGO_PATH_CHANGED_EVENT, readClubLogoPath } from "@/lib/club-logo-preference";
import { clubsService } from "@/services/clubs.service";
import { sportsService } from "@/services/sports.service";

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return name.slice(0, 2).toUpperCase() || "?";
};

export const WorkspaceContextLabel = () => {
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const [clubLogoPath, setClubLogoPath] = useState<string | null>(() => readClubLogoPath(selectedClubId));

  const clubsQuery = useQuery({
    queryKey: ["clubs", "list"],
    queryFn: clubsService.getClubs,
  });
  const sportsQuery = useQuery({
    queryKey: ["sports", "list"],
    queryFn: sportsService.getSports,
    enabled: Boolean(selectedClubId),
  });

  const clubs = clubsQuery.data?.data ?? [];
  const selectedClub = clubs.find((c) => c.id === selectedClubId);

  const sportsForSelected = useMemo(() => {
    if (!selectedClubId) return [];
    const fromEndpoint = (sportsQuery.data?.data ?? []).filter((s) => s.club.id === selectedClubId);
    if (fromEndpoint.length > 0) {
      return fromEndpoint.map((s) => ({ id: s.id, name: s.name, isActive: s.isActive }));
    }
    return (selectedClub?.sports ?? []).map((s) => ({ id: s.id, name: s.name, isActive: s.isActive }));
  }, [selectedClubId, sportsQuery.data?.data, selectedClub]);

  const selectedSport = sportsForSelected.find((s) => s.id === selectedSportId);

  const clubTitle = env.clubName ?? selectedClub?.name ?? null;
  const clubLoading = !clubTitle && clubsQuery.isLoading;
  const logoUrl = clubLogoPath ?? env.clubLogoUrl;

  useEffect(() => {
    setClubLogoPath(readClubLogoPath(selectedClubId));
  }, [selectedClubId]);

  useEffect(() => {
    const onPathChanged = () => setClubLogoPath(readClubLogoPath(selectedClubId));
    window.addEventListener(CLUB_LOGO_PATH_CHANGED_EVENT, onPathChanged);
    return () => window.removeEventListener(CLUB_LOGO_PATH_CHANGED_EVENT, onPathChanged);
  }, [selectedClubId]);

  return (
    <div className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--color-secondary)] text-[11px] font-bold text-white">
        {clubLoading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : logoUrl ? (
          <img src={logoUrl} alt={clubTitle ? `${clubTitle} logo` : "Club logo"} className="h-full w-full object-cover" />
        ) : clubTitle ? (
          getInitials(clubTitle)
        ) : (
          "?"
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold leading-tight text-white">
          {clubLoading ? "Loading..." : (clubTitle ?? "Club")}
        </p>
        <p className="truncate text-[11px] leading-tight text-white/40">
          {selectedSport?.name ?? (env.clubId ? "Sport…" : "No sport selected")}
        </p>
      </div>
    </div>
  );
};
