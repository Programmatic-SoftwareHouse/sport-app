/**
 * Unified workspace + group context switcher.
 *
 * One card, one dropdown. The top section lets the user switch club/sport;
 * the bottom section (warm-tinted) lets them enter a group context.
 * When a group is active the trigger changes shape: the club badge becomes
 * a small pip behind a prominent red group badge, and the primary label
 * shows the group name instead of the club.
 */
import { useEffect, useMemo, useState } from "react";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Layers, Loader2, X } from "lucide-react";
import { useSessionStore } from "@/app/store";
import { env } from "@/lib/env";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";
import { sportsService } from "@/services/sports.service";
import { groupsService } from "@/services/groups.service";
import { CLUB_LOGO_PATH_CHANGED_EVENT, readClubLogoPath } from "@/lib/club-logo-preference";
import type { GroupRecord } from "@/services/api/swagger-contract";

// ─── helpers ──────────────────────────────────────────────────────────────────

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "?";
};

const flattenGroups = (groups: GroupRecord[]): GroupRecord[] =>
  groups.flatMap((g) => [g, ...flattenGroups(g.subGroups ?? [])]);

// ─── Stacked badge ─────────────────────────────────────────────────────────
// Shows a large group badge with a tiny club badge peeking from behind.

type StackedBadgeProps = {
  clubLabel: string;
  groupLabel: string;
};

const StackedBadge = ({ clubLabel, groupLabel }: StackedBadgeProps) => (
  <div className="relative h-8 w-8 shrink-0">
    {/* club pip — bottom-right corner */}
    <span className="absolute -bottom-0.5 -right-0.5 z-10 flex h-[18px] w-[18px] items-center justify-center rounded-md bg-white/[0.12] text-[7px] font-black text-white/50 ring-2 ring-[#1a0008]">
      {clubLabel}
    </span>
    {/* group badge — full size, on top */}
    <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-red-500 text-[11px] font-bold text-white shadow-[0_0_14px_rgba(239,68,68,0.45)]">
      {groupLabel}
    </span>
  </div>
);

// ─── Component ────────────────────────────────────────────────────────────────

type WorkspaceSwitcherProps = {
  onChanged?: () => void;
};

export const WorkspaceSwitcher = ({ onChanged }: WorkspaceSwitcherProps) => {
  const selectedClubId  = useSessionStore((s) => s.selectedClubId);
  const selectedSportId = useSessionStore((s) => s.selectedSportId);
  const selectedGroupId = useSessionStore((s) => s.selectedGroupId);
  const setSelectedClubId  = useSessionStore((s) => s.setSelectedClubId);
  const setSelectedSportId = useSessionStore((s) => s.setSelectedSportId);
  const setSelectedGroupId = useSessionStore((s) => s.setSelectedGroupId);
  const clearGroupMode     = useSessionStore((s) => s.clearGroupMode);

  const isGroupMode = Boolean(selectedGroupId);
  const isWorkspaceLocked = Boolean(env.clubId);

  // ── club logo for fixed-tenant badge ────────────────────────────────────────
  const [clubLogoPath, setClubLogoPath] = useState<string | null>(() => readClubLogoPath(selectedClubId));
  useEffect(() => { setClubLogoPath(readClubLogoPath(selectedClubId)); }, [selectedClubId]);
  useEffect(() => {
    const onPathChanged = () => setClubLogoPath(readClubLogoPath(selectedClubId));
    window.addEventListener(CLUB_LOGO_PATH_CHANGED_EVENT, onPathChanged);
    return () => window.removeEventListener(CLUB_LOGO_PATH_CHANGED_EVENT, onPathChanged);
  }, [selectedClubId]);

  // ── data ────────────────────────────────────────────────────────────────────
  const clubsQuery = useQuery({ queryKey: ["clubs", "list"], queryFn: clubsService.getClubs });
  const sportsQuery = useQuery({ queryKey: ["sports", "list"], queryFn: sportsService.getSports });
  const groupsQuery = useQuery({
    queryKey: ["groups", "list", selectedSportId],
    queryFn: () => groupsService.getGroups({ sportId: selectedSportId ?? undefined }),
    enabled: Boolean(selectedSportId),
  });

  const clubs = clubsQuery.data?.data ?? [];
  const selectedClub = clubs.find((c) => c.id === selectedClubId);

  const sportsForSelected = useMemo(() => {
    if (!selectedClubId) return [];
    const fromEndpoint = (sportsQuery.data?.data ?? []).filter((s) => s.club.id === selectedClubId);
    if (fromEndpoint.length > 0) return fromEndpoint.map((s) => ({ id: s.id, name: s.name }));
    return (selectedClub?.sports ?? []).map((s) => ({ id: s.id, name: s.name }));
  }, [selectedClubId, sportsQuery.data?.data, selectedClub]);

  const selectedSport = sportsForSelected.find((s) => s.id === selectedSportId);

  const clubsWithSports = clubs.map((club) => {
    const fromEndpoint = (sportsQuery.data?.data ?? []).filter((s) => s.club.id === club.id);
    const sports =
      fromEndpoint.length > 0
        ? fromEndpoint.map((s) => ({ id: s.id, name: s.name }))
        : (club.sports ?? []).map((s) => ({ id: s.id, name: s.name }));
    return { ...club, availableSports: sports };
  });

  const allGroups = flattenGroups(groupsQuery.data?.data ?? []);
  const selectedGroup = allGroups.find((g) => g.id === selectedGroupId);

  // resolved display name/logo for the club
  const clubTitle = env.clubName ?? selectedClub?.name ?? null;
  const logoUrl   = clubLogoPath ?? env.clubLogoUrl;
  const isWorkspaceLoading = clubsQuery.isLoading && !clubTitle;

  // ── club badge (shared between trigger states) ───────────────────────────
  const ClubBadge = ({ size = "full" }: { size?: "full" | "pip" }) =>
    size === "pip" ? (
      <span className="absolute -bottom-0.5 -right-0.5 z-10 flex h-[18px] w-[18px] items-center justify-center rounded-md bg-[#122240] text-[7px] font-black text-[#6b8aaa] ring-2 ring-[#091221]">
        {isWorkspaceLoading ? "…" : logoUrl ? "·" : initials(clubTitle ?? "?")}
      </span>
    ) : (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--color-secondary)] text-[11px] font-bold text-white">
        {isWorkspaceLoading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : logoUrl ? (
          <img src={logoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          initials(clubTitle ?? "?")
        )}
      </div>
    );

  // ── trigger content ─────────────────────────────────────────────────────────
  const triggerBadge = isGroupMode ? (
    <div className="relative h-8 w-8 shrink-0">
      <ClubBadge size="pip" />
      <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-red-500 text-[11px] font-bold text-white shadow-[0_0_14px_rgba(239,68,68,0.40)]">
        {selectedGroup?.name ? initials(selectedGroup.name) : "G"}
      </span>
    </div>
  ) : (
    <ClubBadge size="full" />
  );

  const triggerText = isGroupMode ? (
    <div className="min-w-0 flex-1">
      <p className="truncate text-[13px] font-semibold leading-tight text-[#dce4ee]">
        {selectedGroup?.name ?? "Group"}
      </p>
      <p className="truncate text-[11px] leading-tight text-[#4a6585]">
        {[clubTitle, selectedSport?.name].filter(Boolean).join(" · ") || "No workspace"}
      </p>
    </div>
  ) : (
    <div className="min-w-0 flex-1">
      <p className="truncate text-[13px] font-semibold leading-tight text-[#dce4ee]">
        {isWorkspaceLoading ? "Loading…" : (clubTitle ?? "Select club")}
      </p>
      <p className="truncate text-[11px] leading-tight text-[#4a6585]">
        {selectedSport?.name ?? "No sport selected"}
      </p>
    </div>
  );

  // ── render ───────────────────────────────────────────────────────────────────
  return (
    <Menu as="div" className="relative">
      <MenuButton
        className={cn(
          "group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all duration-200 focus:outline-none",
          isGroupMode ? "hover:bg-red-500/10" : "hover:bg-[#0d1a30]",
        )}
      >
        {triggerBadge}
        {triggerText}
        <ChevronsUpDown
          size={14}
          className="shrink-0 text-[#3a4f68] transition-colors group-hover:text-[#6b8aaa]"
        />
      </MenuButton>

      <MenuItems
        anchor="top start"
        className="z-50 mb-3 w-72 overflow-hidden rounded-2xl border border-[#e2e8f4] bg-white shadow-2xl focus:outline-none"
      >
        {/* ── Workspace section ────────────────────────────────────────────── */}
        <div className="bg-[#f7f9fd] px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9aaac4]">
            {isWorkspaceLocked ? "Workspace" : "Switch workspace"}
          </p>
        </div>

        {isWorkspaceLocked ? (
          /* Fixed-tenant: read-only workspace row */
          <div className="flex items-center gap-2.5 px-3 py-3">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--color-secondary)] text-[10px] font-bold text-white">
              {logoUrl ? <img src={logoUrl} alt="" className="h-full w-full object-cover" /> : initials(clubTitle ?? "?")}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-[#1e2d4a]">{clubTitle ?? "Club"}</p>
              <p className="truncate text-[11px] text-[#8898b8]">{selectedSport?.name ?? "—"}</p>
            </div>
          </div>
        ) : (
          <div className="max-h-52 overflow-y-auto p-1.5">
            {clubsWithSports.length === 0 ? (
              <p className="px-3 py-3 text-sm text-[#8898b8]">No clubs available.</p>
            ) : (
              clubsWithSports.map((club) => (
                <div key={club.id} className="mb-2 last:mb-0">
                  <div className="flex items-center gap-2 px-2 py-1.5">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[var(--color-secondary)]/12 text-[8px] font-black text-[var(--color-secondary)]">
                      {initials(club.name)}
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#8898b8]">
                      {club.name}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    {club.availableSports.length === 0 ? (
                      <p className="px-3 py-1.5 text-xs text-[#b0bdd6]">No sports</p>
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
                                  clearGroupMode();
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
        )}

        {/* ── Group context section ─────────────────────────────────────────── */}
        <div className="border-t border-[#f0e8e8] bg-[#fff8f8] px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <Layers size={9} className="text-[#c97070]" />
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#c97070]">
              Group context
            </p>
          </div>
        </div>

        <div className="bg-[#fffafa] p-1.5">
          {isGroupMode && (
            <MenuItem>
              {({ focus }) => (
                <button
                  type="button"
                  onClick={() => { clearGroupMode(); onChanged?.(); }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors text-[#c97070]",
                    focus && "bg-red-50",
                  )}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-red-100">
                    <X size={10} className="text-red-400" />
                  </span>
                  Exit group context
                </button>
              )}
            </MenuItem>
          )}

          {!selectedSportId ? (
            <p className="px-3 py-2.5 text-[12px] text-[#c9a9a9]">Select a sport first.</p>
          ) : groupsQuery.isLoading ? (
            <div className="flex items-center justify-center py-3">
              <Loader2 size={14} className="animate-spin text-[#c97070]" />
            </div>
          ) : allGroups.length === 0 ? (
            <p className="px-3 py-2.5 text-[12px] text-[#c9a9a9]">No groups in this sport.</p>
          ) : (
            <div className="max-h-40 overflow-y-auto space-y-0.5">
              {allGroups.map((group) => {
                const isActive = selectedGroupId === group.id;
                return (
                  <MenuItem key={group.id}>
                    {({ focus }) => (
                      <button
                        type="button"
                        onClick={() => { setSelectedGroupId(group.id); onChanged?.(); }}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                          focus && !isActive && "bg-red-50/60",
                          isActive ? "bg-red-50 font-semibold text-red-600" : "text-[#5a3535]",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[8px] font-black",
                            isActive ? "bg-red-500 text-white" : "bg-[#f5e8e8] text-[#c97070]",
                          )}
                        >
                          {isActive ? <Check size={11} /> : initials(group.name ?? "?")}
                        </span>
                        <span className="truncate">{group.name ?? "Unnamed"}</span>
                      </button>
                    )}
                  </MenuItem>
                );
              })}
            </div>
          )}
        </div>
      </MenuItems>
    </Menu>
  );
};
