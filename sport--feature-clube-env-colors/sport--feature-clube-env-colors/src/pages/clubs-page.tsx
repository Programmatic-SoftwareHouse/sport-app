import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, Pencil, Plus, Trophy } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import { env } from "@/lib/env";
import { clubsService } from "@/services/clubs.service";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return name.slice(0, 2).toUpperCase() || "?";
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ClubsPage = () => {
  usePageTitle("Clubs");
  const navigate        = useNavigate();
  const selectedClubId  = useSessionStore((state) => state.selectedClubId);

  // In fixed-tenant mode the clubs list is irrelevant — send the user to settings for the locked club.
  if (env.clubId) return <Navigate to="/settings" replace />;

  const clubsQuery = useQuery({ queryKey: ["clubs", "list"], queryFn: clubsService.getClubs });

  if (clubsQuery.isLoading) return <PageLoader label="Loading clubs..." />;
  if (clubsQuery.isError)
    return <EmptyState title="Could not load clubs" description="Please verify clubs API permissions and try again." />;

  const clubs = clubsQuery.data?.data ?? [];
  if (clubs.length === 0)
    return <EmptyState title="No clubs found" description="No clubs are assigned to your account." />;

  const totalSports = clubs.reduce((sum, c) => sum + c.sports.length, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-9 text-white">
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-white/40">Sports Management</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Your Clubs</h1>
            <p className="mt-2 text-sm text-white/50">
              {clubs.length} club{clubs.length !== 1 ? "s" : ""}
              {totalSports > 0 && ` · ${totalSports} sport${totalSports !== 1 ? "s" : ""} total`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <img src="/logo_white.svg" alt="" aria-hidden className="h-8 w-auto opacity-20" />
            <Button
              className="gap-2 bg-white font-semibold text-[var(--color-tertiary)] hover:bg-white/90"
              onClick={() => navigate("/clubs/new")}
            >
              <Plus size={14} />
              New club
            </Button>
          </div>
        </div>
      </div>

      {/* Club grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {clubs.map((club) => {
          const isCurrent   = selectedClubId === club.id;
          const activeSports = club.sports.filter((s) => s.isActive);

          return (
            <div
              key={club.id}
              className={cn(
                "group flex flex-col overflow-hidden rounded-xl border bg-white transition-shadow hover:shadow-md",
                isCurrent
                  ? "border-[var(--color-primary)]/30 shadow-sm shadow-[var(--color-primary)]/10"
                  : "border-gray-200 shadow-sm",
              )}
            >
              {isCurrent && <div className="h-0.5 w-full bg-[var(--color-primary)]" />}

              <div className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-sm font-bold text-white">
                    {getInitials(club.name)}
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-[15px] font-semibold text-gray-900">{club.name}</h3>
                      {isCurrent && (
                        <span className="flex items-center gap-1 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/8 px-2 py-0.5 text-[11px] font-medium text-[var(--color-primary)]">
                          <Check size={9} />
                          Active workspace
                        </span>
                      )}
                      {!club.isActive && (
                        <span className="rounded-full border border-gray-200 px-2 py-0.5 text-[11px] text-gray-400">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-gray-500">
                      {club.description?.trim() || "No description provided."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[13px] text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <Trophy size={12} className="text-[var(--color-secondary)]" />
                    {club.sports.length} sport{club.sports.length !== 1 ? "s" : ""}
                    {activeSports.length > 0 && activeSports.length < club.sports.length && (
                      <span className="text-gray-300">({activeSports.length} active)</span>
                    )}
                  </span>
                  <span className="text-gray-200">·</span>
                  <span className="font-mono text-[12px]">#{club.inviteCode}</span>
                </div>

                {club.sports.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {club.sports.slice(0, 6).map((sport) => (
                      <span
                        key={sport.id}
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[12px] font-medium",
                          sport.isActive ? "bg-gray-100 text-gray-700" : "bg-gray-50 text-gray-400",
                        )}
                      >
                        {sport.name}
                      </span>
                    ))}
                    {club.sports.length > 6 && (
                      <span className="rounded-md bg-gray-50 px-2 py-0.5 text-[12px] text-gray-400">
                        +{club.sports.length - 6}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 border-t border-gray-100 bg-gray-50/50 px-5 py-3">
                <button
                  onClick={() => navigate(`/clubs/${club.id}/edit`)}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
                >
                  <Pencil size={12} />
                  Edit
                </button>
                <Link to={`/clubs/${club.id}`} className="ml-auto">
                  <Button className="h-8 gap-1 px-3 text-[13px]">
                    Open
                    <ChevronRight size={13} />
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
