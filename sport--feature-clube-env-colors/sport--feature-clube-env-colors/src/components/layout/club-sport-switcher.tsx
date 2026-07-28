import { useMemo } from "react";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { useSessionStore } from "@/app/store";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";
import { sportsService } from "@/services/sports.service";

type ClubSportSwitcherProps = {
  onChanged?: () => void;
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return name.slice(0, 2).toUpperCase() || "?";
};

export const ClubSportSwitcher = ({ onChanged }: ClubSportSwitcherProps) => {
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const setSelectedClubId = useSessionStore((state) => state.setSelectedClubId);
  const setSelectedSportId = useSessionStore((state) => state.setSelectedSportId);

  const clubsQuery = useQuery({
    queryKey: ["clubs", "list"],
    queryFn: clubsService.getClubs,
  });
  const sportsQuery = useQuery({
    queryKey: ["sports", "list"],
    queryFn: sportsService.getSports,
  });

  const clubs = clubsQuery.data?.data ?? [];
  const selectedClub = clubs.find((c) => c.id === selectedClubId);

  const sportsForSelected = useMemo(() => {
    if (!selectedClubId) return [];
    const fromEndpoint = (sportsQuery.data?.data ?? []).filter((s) => s.club.id === selectedClubId);
    if (fromEndpoint.length > 0) return fromEndpoint.map((s) => ({ id: s.id, name: s.name, isActive: s.isActive }));
    return (selectedClub?.sports ?? []).map((s) => ({ id: s.id, name: s.name, isActive: s.isActive }));
  }, [selectedClubId, sportsQuery.data?.data, selectedClub]);

  const selectedSport = sportsForSelected.find((s) => s.id === selectedSportId);

  const clubsWithSports = clubs.map((club) => {
    const fromEndpoint = (sportsQuery.data?.data ?? []).filter((s) => s.club.id === club.id);
    const sports =
      fromEndpoint.length > 0
        ? fromEndpoint.map((s) => ({ id: s.id, name: s.name, isActive: s.isActive }))
        : (club.sports ?? []).map((s) => ({ id: s.id, name: s.name, isActive: s.isActive }));
    return { ...club, availableSports: sports };
  });

  const isLoading = clubsQuery.isLoading;

  return (
    <Menu as="div" className="relative">
      <MenuButton className="group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/10 focus:outline-none">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-secondary)] text-[11px] font-bold text-white">
          {isLoading ? <Loader2 size={13} className="animate-spin" /> : (selectedClub ? getInitials(selectedClub.name) : "?")}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight text-white">
            {isLoading ? "Loading..." : (selectedClub?.name ?? "Select club")}
          </p>
          <p className="truncate text-[11px] leading-tight text-white/40">
            {selectedSport?.name ?? "No sport selected"}
          </p>
        </div>
        <ChevronsUpDown size={14} className="shrink-0 text-white/30 transition-colors group-hover:text-white/60" />
      </MenuButton>

      <MenuItems
        anchor="top start"
        className="z-50 mb-3 w-64 overflow-hidden rounded-2xl border border-[#e2e8f4] bg-white shadow-2xl focus:outline-none"
      >
        <div className="bg-[#f7f9fd] px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9aaac4]">Switch workspace</p>
        </div>

        <div className="max-h-64 overflow-y-auto p-1.5">
          {clubsWithSports.length === 0 ? (
            <p className="px-3 py-3 text-sm text-[#8898b8]">No clubs available.</p>
          ) : (
            clubsWithSports.map((club) => (
              <div key={club.id} className="mb-2 last:mb-0">
                <div className="flex items-center gap-2 px-2 py-1.5">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[var(--color-secondary)]/12 text-[8px] font-black text-[var(--color-secondary)]">
                    {getInitials(club.name)}
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#8898b8]">{club.name}</p>
                </div>

                <div className="space-y-0.5">
                  {club.availableSports.length === 0 ? (
                    <p className="px-3 py-1.5 text-xs text-[#b0bdd6]">No sports available</p>
                  ) : (
                    club.availableSports.map((sport) => {
                      const isActive = selectedClubId === club.id && selectedSportId === sport.id;
                      return (
                        <MenuItem key={sport.id}>
                          {({ focus }) => (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedClubId(club.id);
                                setSelectedSportId(sport.id);
                                onChanged?.();
                              }}
                              className={cn(
                                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                                focus && !isActive && "bg-[#f0f5ff]",
                                isActive
                                  ? "bg-[var(--color-primary)]/8 font-semibold text-[var(--color-primary)]"
                                  : "text-[#3d4f72]",
                              )}
                            >
                              <span
                                className={cn(
                                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-md",
                                  isActive ? "bg-[var(--color-primary)] text-white" : "bg-[#eef1f8] text-[#8898b8]",
                                )}
                              >
                                {isActive ? <Check size={11} /> : null}
                              </span>
                              {sport.name}
                            </button>
                          )}
                        </MenuItem>
                      );
                    })
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </MenuItems>
    </Menu>
  );
};
