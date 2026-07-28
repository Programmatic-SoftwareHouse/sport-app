import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/app/store";
import { env } from "@/lib/env";
import { sportsService } from "@/services/sports.service";

/**
 * When `VITE_CLUB_ID` is set without `VITE_SPORT_ID`, pick the first active sport
 * (or first sport) for API calls that require `X-Sport-Id`.
 */
export const TenantEnvBootstrap = () => {
  const selectedClubId = useSessionStore((s) => s.selectedClubId);
  const selectedSportId = useSessionStore((s) => s.selectedSportId);
  const setSelectedSportId = useSessionStore((s) => s.setSelectedSportId);

  const sportsQuery = useQuery({
    queryKey: ["sports", "club", selectedClubId],
    queryFn: () => sportsService.getSportsByClub(selectedClubId!),
    enabled: Boolean(env.clubId && selectedClubId === env.clubId && !env.sportId && selectedClubId),
  });

  useEffect(() => {
    if (!env.clubId || env.sportId || !selectedClubId || selectedClubId !== env.clubId) {
      return;
    }
    const sports = sportsQuery.data?.data ?? [];
    if (sports.length === 0) {
      return;
    }
    const exists = selectedSportId && sports.some((s) => s.id === selectedSportId);
    if (exists) {
      return;
    }
    const first = sports.find((s) => s.isActive) ?? sports[0];
    if (first) {
      setSelectedSportId(first.id);
    }
  }, [selectedClubId, selectedSportId, sportsQuery.data?.data, setSelectedSportId]);

  return null;
};
