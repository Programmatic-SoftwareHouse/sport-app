import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { matchesService } from "@/services/matches.service";
import { matchStatsService } from "@/services/match-stats.service";
import type {
  MatchRecord,
  MatchStatsData,
  MatchSide,
  MatchPeriod,
  GoalType,
} from "@/services/api/swagger-contract";

const getTeamName = (team: MatchRecord["homeTeam"], fallback: string) =>
  team?.name?.trim() ? team.name : fallback;

type EventType =
  | "goal" | "shot" | "shotOnGoal" | "pass" | "save"
  | "yellowCard" | "redCard" | "duel" | "corner"
  | "offside" | "penalty" | "substitution" | "freeKick";

type QuickFormState = {
  type: EventType;
  side: MatchSide;
  period: MatchPeriod;
  minute: string;
  playerName: string;
  extraA: string;
  extraB: string;
} | null;

type FeedFilter = "all" | EventType;

const EVENT_CONFIG: Record<
  EventType,
  { label: string; emoji: string; color: string; bg: string; extraALabel?: string; extraBLabel?: string }
> = {
  goal:         { label: "Goal",         emoji: "⚽", color: "text-emerald-600", bg: "bg-emerald-50 hover:bg-emerald-100", extraALabel: "Assist player", extraBLabel: "Goal type (e.g. Penalty)" },
  shot:         { label: "Shot",         emoji: "🎯", color: "text-blue-600",    bg: "bg-blue-50 hover:bg-blue-100" },
  shotOnGoal:   { label: "On Target",    emoji: "🥅", color: "text-indigo-600",  bg: "bg-indigo-50 hover:bg-indigo-100" },
  pass:         { label: "Pass",         emoji: "🔄", color: "text-sky-600",     bg: "bg-sky-50 hover:bg-sky-100" },
  save:         { label: "Save",         emoji: "🧤", color: "text-violet-600",  bg: "bg-violet-50 hover:bg-violet-100" },
  yellowCard:   { label: "Yellow Card",  emoji: "🟡", color: "text-amber-600",   bg: "bg-amber-50 hover:bg-amber-100", extraALabel: "Reason" },
  redCard:      { label: "Red Card",     emoji: "🔴", color: "text-red-600",     bg: "bg-red-50 hover:bg-red-100",     extraALabel: "Reason" },
  duel:         { label: "Duel",         emoji: "⚔️",  color: "text-orange-600", bg: "bg-orange-50 hover:bg-orange-100", extraALabel: "Opponent player" },
  corner:       { label: "Corner",       emoji: "🚩", color: "text-teal-600",    bg: "bg-teal-50 hover:bg-teal-100" },
  offside:      { label: "Offside",      emoji: "🚫", color: "text-rose-600",    bg: "bg-rose-50 hover:bg-rose-100",   extraALabel: "Caused by player" },
  penalty:      { label: "Penalty",      emoji: "⚡", color: "text-yellow-600",  bg: "bg-yellow-50 hover:bg-yellow-100", extraALabel: "Reason" },
  substitution: { label: "Substitution", emoji: "🔃", color: "text-cyan-600",    bg: "bg-cyan-50 hover:bg-cyan-100",   extraALabel: "Player out", extraBLabel: "Player in" },
  freeKick:     { label: "Free Kick",    emoji: "🦵", color: "text-pink-600",    bg: "bg-pink-50 hover:bg-pink-100",   extraALabel: "Reason" },
};

const GOAL_TYPE_OPTIONS: { value: GoalType; label: string }[] = [
  { value: "FreePlay", label: "Free Play" },
  { value: "CounterAttack", label: "Counter Attack" },
  { value: "KickOff", label: "Kick Off" },
  { value: "FreeKick", label: "Free Kick" },
  { value: "ThrowIn", label: "Throw In" },
  { value: "Penalty", label: "Penalty" },
];

const getStatCount = (stats: MatchStatsData, type: EventType, side?: MatchSide): number => {
  const map: Record<EventType, (keyof MatchStatsData) | null> = {
    goal: "goals", shot: "shots", shotOnGoal: "shotsOnGoal", pass: "passes",
    save: "saves", yellowCard: "yellowCards", redCard: "redCards", duel: "duels",
    corner: "corners", offside: "offsides", penalty: "penalties",
    substitution: "substitutions", freeKick: "freeKicks",
  };
  const key = map[type];
  if (!key) return 0;
  const arr = stats[key] as { side?: MatchSide | null }[] | undefined;
  if (!arr) return 0;
  return side ? arr.filter((i) => i.side === side).length : arr.length;
};

type FeedItem = {
  id: string;
  type: EventType;
  side?: MatchSide | null;
  minute?: number | null;
  label: string;
  sub?: string;
};

const buildFeed = (stats: MatchStatsData): FeedItem[] => {
  const items: FeedItem[] = [];
  const push = (type: EventType, arr: { id: string; side?: MatchSide | null; minute?: number | null; playerName?: string | null; [k: string]: unknown }[] | undefined, labelFn: (i: typeof arr[0]) => { label: string; sub?: string }) => {
    for (const item of arr ?? []) {
      const { label, sub } = labelFn(item);
      items.push({ id: item.id, type, side: item.side, minute: item.minute, label, sub });
    }
  };
  push("goal", stats.goals, (i) => ({ label: i.playerName ?? "Unknown scorer", sub: [i.goalType as string, i.assistPlayerName ? `Assist: ${i.assistPlayerName}` : null].filter(Boolean).join(" · ") || undefined }));
  push("shot", stats.shots, (i) => ({ label: i.playerName ?? "Unknown player" }));
  push("shotOnGoal", stats.shotsOnGoal, (i) => ({ label: i.playerName ?? "Unknown player" }));
  push("pass", stats.passes, (i) => ({ label: i.playerName ?? "Unknown player" }));
  push("save", stats.saves, (i) => ({ label: i.playerName ?? "Unknown player" }));
  push("yellowCard", stats.yellowCards, (i) => ({ label: i.playerName ?? "Unknown player", sub: (i.reason as string | null) ?? undefined }));
  push("redCard", stats.redCards, (i) => ({ label: i.playerName ?? "Unknown player", sub: (i.reason as string | null) ?? undefined }));
  push("duel", stats.duels, (i) => ({ label: i.playerName ?? "Unknown player", sub: i.opponentPlayerName ? `vs ${i.opponentPlayerName}` : undefined }));
  push("corner", stats.corners, (i) => ({ label: i.playerName ?? "Unknown player" }));
  push("offside", stats.offsides, (i) => ({ label: i.playerName ?? "Unknown player", sub: i.causedByPlayerName ? `Caused by: ${i.causedByPlayerName}` : undefined }));
  push("penalty", stats.penalties, (i) => ({ label: i.playerName ?? "Unknown player", sub: (i.reason as string | null) ?? undefined }));
  push("substitution", stats.substitutions as never, (i) => ({ label: `${(i as Record<string, unknown>).playerInName ?? "?"} ↔ ${(i as Record<string, unknown>).playerOutName ?? "?"}` }));
  push("freeKick", stats.freeKicks, (i) => ({ label: i.playerName ?? "Unknown player", sub: (i.reason as string | null) ?? undefined }));
  return items.sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999));
};

const SideToggle = ({
  value,
  onChange,
  homeName,
  awayName,
}: {
  value: MatchSide;
  onChange: (v: MatchSide) => void;
  homeName: string;
  awayName: string;
}) => (
  <div className="flex rounded-xl overflow-hidden border border-[#dce3f2]">
    <button
      type="button"
      onClick={() => onChange("Home")}
      className={`flex-1 px-4 py-2 text-sm font-semibold transition-colors ${
        value === "Home"
          ? "bg-[var(--color-primary)] text-white"
          : "bg-white text-[#64708b] hover:bg-[#f0f3fb]"
      }`}
    >
      {homeName}
    </button>
    <button
      type="button"
      onClick={() => onChange("Away")}
      className={`flex-1 px-4 py-2 text-sm font-semibold transition-colors ${
        value === "Away"
          ? "bg-emerald-500 text-white"
          : "bg-white text-[#64708b] hover:bg-[#f0f3fb]"
      }`}
    >
      {awayName}
    </button>
  </div>
);

const PeriodToggle = ({ value, onChange }: { value: MatchPeriod; onChange: (v: MatchPeriod) => void }) => (
  <div className="flex rounded-xl overflow-hidden border border-[#dce3f2]">
    <button
      type="button"
      onClick={() => onChange("FirstHalf")}
      className={`flex-1 px-3 py-1.5 text-xs font-semibold transition-colors ${
        value === "FirstHalf"
          ? "bg-[var(--color-tertiary)] text-white"
          : "bg-white text-[#64708b] hover:bg-[#f0f3fb]"
      }`}
    >
      1st Half
    </button>
    <button
      type="button"
      onClick={() => onChange("SecondHalf")}
      className={`flex-1 px-3 py-1.5 text-xs font-semibold transition-colors ${
        value === "SecondHalf"
          ? "bg-[var(--color-tertiary)] text-white"
          : "bg-white text-[#64708b] hover:bg-[#f0f3fb]"
      }`}
    >
      2nd Half
    </button>
  </div>
);

export const MatchStatsEditPage = () => {
  usePageTitle("Edit Match Stats");
  const navigate = useNavigate();
  const { matchId } = useParams<{ matchId: string }>();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [quickForm, setQuickForm] = useState<QuickFormState>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all");
  const [isPending, setIsPending] = useState(false);

  const matchQuery = useQuery({
    queryKey: ["matches", "detail", matchId],
    queryFn: () => matchesService.getMatchById(matchId!),
    enabled: Boolean(matchId),
  });

  const statsQuery = useQuery({
    queryKey: ["matches", "stats", matchId],
    queryFn: () => matchStatsService.getStats(matchId!),
    enabled: Boolean(matchId),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["matches", "stats", matchId] });

  const deleteMutation = useMutation({
    mutationFn: async ({ type, id }: { type: EventType; id: string }) => {
      const m = matchId!;
      switch (type) {
        case "goal": return matchStatsService.deleteGoal(m, id);
        case "shot": return matchStatsService.deleteShot(m, id);
        case "shotOnGoal": return matchStatsService.deleteShotOnGoal(m, id);
        case "pass": return matchStatsService.deletePass(m, id);
        case "save": return matchStatsService.deleteSave(m, id);
        case "yellowCard": return matchStatsService.deleteYellowCard(m, id);
        case "redCard": return matchStatsService.deleteRedCard(m, id);
        case "duel": return matchStatsService.deleteDuel(m, id);
        case "corner": return matchStatsService.deleteCorner(m, id);
        case "offside": return matchStatsService.deleteOffside(m, id);
        case "penalty": return matchStatsService.deletePenalty(m, id);
        case "substitution": return matchStatsService.deleteSubstitution(m, id);
        case "freeKick": return matchStatsService.deleteFreeKick(m, id);
      }
    },
    onSuccess: () => { pushToast("Event removed.", "success"); invalidate(); },
    onError: (e: Error) => pushToast(e.message, "error"),
  });

  const openQuickForm = (type: EventType) => {
    setQuickForm({ type, side: "Home", period: "FirstHalf", minute: "", playerName: "", extraA: "", extraB: "" });
  };

  const handleSubmit = async () => {
    if (!quickForm || !matchId) return;
    const { type, side, period, minute, playerName, extraA, extraB } = quickForm;
    const minuteNum = minute.trim() ? Math.floor(Number(minute)) : undefined;
    const base = { side, period, minute: minuteNum, playerName: playerName.trim() || null };

    setIsPending(true);
    try {
      switch (type) {
        case "goal":
          await matchStatsService.addGoal(matchId, {
            ...base,
            assistPlayerName: extraA.trim() || null,
            goalType: (GOAL_TYPE_OPTIONS.find((o) => o.label === extraB || o.value === extraB)?.value as GoalType) ?? null,
          });
          break;
        case "shot": await matchStatsService.addShot(matchId, base); break;
        case "shotOnGoal": await matchStatsService.addShotOnGoal(matchId, base); break;
        case "pass": await matchStatsService.addPass(matchId, base); break;
        case "save": await matchStatsService.addSave(matchId, base); break;
        case "yellowCard": await matchStatsService.addYellowCard(matchId, { ...base, reason: extraA.trim() || null }); break;
        case "redCard": await matchStatsService.addRedCard(matchId, { ...base, reason: extraA.trim() || null }); break;
        case "duel": await matchStatsService.addDuel(matchId, { ...base, opponentPlayerName: extraA.trim() || null }); break;
        case "corner": await matchStatsService.addCorner(matchId, base); break;
        case "offside": await matchStatsService.addOffside(matchId, { ...base, causedByPlayerName: extraA.trim() || null }); break;
        case "penalty": await matchStatsService.addPenalty(matchId, { ...base, reason: extraA.trim() || null }); break;
        case "substitution":
          await matchStatsService.addSubstitution(matchId, { side, period, minute: minuteNum, playerOutName: extraA.trim() || null, playerInName: extraB.trim() || null });
          break;
        case "freeKick": await matchStatsService.addFreeKick(matchId, { ...base, reason: extraA.trim() || null }); break;
      }
      pushToast(`${EVENT_CONFIG[type].label} added.`, "success");
      invalidate();
      setQuickForm(null);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Failed to add event.", "error");
    } finally {
      setIsPending(false);
    }
  };

  if (!matchId) return <EmptyState title="No match selected" description="Return to matches and select a valid match." />;
  if (matchQuery.isLoading) return <PageLoader label="Loading match..." />;
  if (matchQuery.isError || !matchQuery.data?.data) {
    return (
      <EmptyState
        title="Could not load match"
        description="The match may not exist or you may not have permission."
        actionLabel="Back to Matches"
        onAction={() => navigate("/matches")}
      />
    );
  }

  const match = matchQuery.data.data;
  const stats: MatchStatsData = (statsQuery.data?.data as MatchStatsData | null) ?? {};
  const homeTeamName = getTeamName(match.homeTeam, "Home");
  const awayTeamName = getTeamName(match.awayTeam, "Away");
  const feed = buildFeed(stats);
  const filteredFeed = feedFilter === "all" ? feed : feed.filter((i) => i.type === feedFilter);
  const hasScore = typeof match.homeScore === "number" && typeof match.awayScore === "number";

  const cfg = quickForm ? EVENT_CONFIG[quickForm.type] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="gap-2" onClick={() => navigate(`/matches/${matchId}`)}>
          <ArrowLeft size={14} />
          Back
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => navigate(`/matches/${matchId}`)}>
          <Eye size={14} />
          View stats
        </Button>
      </div>

      <section className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-6 py-5 text-white">
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }} />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="flex-1 text-center">
            <p className="text-lg font-bold">{homeTeamName}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-widest text-[#8aabcf]">Home</p>
          </div>
          <div className="shrink-0 rounded-xl bg-white/10 px-6 py-3 text-center">
            {hasScore ? (
              <p className="text-3xl font-black tabular-nums">{match.homeScore} <span className="text-[#8aabcf]">—</span> {match.awayScore}</p>
            ) : (
              <p className="text-xl font-bold text-white/50">vs</p>
            )}
          </div>
          <div className="flex-1 text-center">
            <p className="text-lg font-bold">{awayTeamName}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-widest text-[#8aabcf]">Away</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <h2 className="mb-1 text-sm font-bold text-[var(--color-tertiary)]">Quick actions</h2>
            <p className="text-xs text-[#8c9bb8]">Tap an event to log it instantly.</p>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-4">
            {(Object.entries(EVENT_CONFIG) as [EventType, (typeof EVENT_CONFIG)[EventType]][]).map(([type, conf]) => {
              const homeCount = getStatCount(stats, type, "Home");
              const awayCount = getStatCount(stats, type, "Away");
              const total = homeCount + awayCount;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => openQuickForm(type)}
                  className={`group relative flex flex-col items-center gap-1.5 rounded-2xl border border-transparent p-3 text-center transition-all ${conf.bg} ${
                    quickForm?.type === type ? "ring-2 ring-[var(--color-primary)] ring-offset-1" : ""
                  }`}
                >
                  <span className="text-2xl leading-none">{conf.emoji}</span>
                  <span className={`text-xs font-semibold leading-tight ${conf.color}`}>{conf.label}</span>
                  {total > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-tertiary)] text-[9px] font-bold text-white">
                      {total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {quickForm && cfg ? (
            <div className="rounded-2xl border-2 border-[var(--color-primary)] bg-white p-4 shadow-md">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-bold text-[var(--color-tertiary)]">
                  {cfg.emoji} Add {cfg.label}
                </p>
                <button
                  type="button"
                  onClick={() => setQuickForm(null)}
                  className="rounded-full p-1 text-[#9aaac4] hover:bg-[#f0f3fb] hover:text-[var(--color-tertiary)]"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#64708b]">Side</p>
                  <SideToggle
                    value={quickForm.side}
                    onChange={(v) => setQuickForm((f) => f && { ...f, side: v })}
                    homeName={homeTeamName}
                    awayName={awayTeamName}
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#64708b]">Period</p>
                  <PeriodToggle
                    value={quickForm.period}
                    onChange={(v) => setQuickForm((f) => f && { ...f, period: v })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="mb-1 text-xs font-medium text-[#64708b]">Minute</p>
                    <Input
                      type="number"
                      min={0}
                      max={120}
                      placeholder="e.g. 45"
                      value={quickForm.minute}
                      onChange={(e) => setQuickForm((f) => f && { ...f, minute: e.target.value })}
                    />
                  </div>
                  {quickForm.type !== "substitution" && (
                    <div>
                      <p className="mb-1 text-xs font-medium text-[#64708b]">Player name</p>
                      <Input
                        placeholder="Optional"
                        value={quickForm.playerName}
                        onChange={(e) => setQuickForm((f) => f && { ...f, playerName: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                {cfg.extraALabel && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-[#64708b]">{cfg.extraALabel}</p>
                    {quickForm.type === "goal" && cfg.extraALabel === "Assist player" ? (
                      <Input
                        placeholder="Optional"
                        value={quickForm.extraA}
                        onChange={(e) => setQuickForm((f) => f && { ...f, extraA: e.target.value })}
                      />
                    ) : (
                      <Input
                        placeholder="Optional"
                        value={quickForm.extraA}
                        onChange={(e) => setQuickForm((f) => f && { ...f, extraA: e.target.value })}
                      />
                    )}
                  </div>
                )}

                {cfg.extraBLabel && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-[#64708b]">{cfg.extraBLabel}</p>
                    {quickForm.type === "goal" ? (
                      <div className="flex flex-wrap gap-1.5">
                        {GOAL_TYPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setQuickForm((f) => f && { ...f, extraB: f.extraB === opt.value ? "" : opt.value })}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                              quickForm.extraB === opt.value
                                ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                                : "border-[#dce3f2] bg-white text-[#64708b] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <Input
                        placeholder="Optional"
                        value={quickForm.extraB}
                        onChange={(e) => setQuickForm((f) => f && { ...f, extraB: e.target.value })}
                      />
                    )}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <Button
                    className={`flex-1 gap-2 text-white ${
                      quickForm.side === "Home"
                        ? "bg-[var(--color-primary)] hover:opacity-90"
                        : "bg-emerald-500 hover:bg-emerald-600"
                    }`}
                    onClick={handleSubmit}
                    isLoading={isPending}
                  >
                    {cfg.emoji} Log {cfg.label}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
            <p className="mb-3 text-sm font-bold text-[var(--color-tertiary)]">Current stats</p>
            <div className="space-y-2">
              {(Object.entries(EVENT_CONFIG) as [EventType, (typeof EVENT_CONFIG)[EventType]][]).map(([type, conf]) => {
                const h = getStatCount(stats, type, "Home");
                const a = getStatCount(stats, type, "Away");
                if (h === 0 && a === 0) return null;
                return (
                  <div key={type} className="flex items-center gap-2 text-sm">
                    <span className="w-5 text-center text-base">{conf.emoji}</span>
                    <span className={`w-5 text-right font-bold ${conf.color}`}>{h}</span>
                    <div className="flex flex-1 overflow-hidden rounded-full">
                      <div
                        className="h-1.5 rounded-l-full bg-[var(--color-primary)] transition-all"
                        style={{ width: h + a > 0 ? `${(h / (h + a)) * 100}%` : "50%" }}
                      />
                      <div
                        className="h-1.5 rounded-r-full bg-emerald-500 transition-all"
                        style={{ width: h + a > 0 ? `${(a / (h + a)) * 100}%` : "50%" }}
                      />
                    </div>
                    <span className={`w-5 font-bold ${conf.color}`}>{a}</span>
                    <span className="w-16 truncate text-xs text-[#9aaac4]">{conf.label}</span>
                  </div>
                );
              })}
              {Object.entries(EVENT_CONFIG).every(([t]) => getStatCount(stats, t as EventType) === 0) && (
                <p className="text-xs text-[#b0bcd6]">No stats logged yet. Use quick actions above.</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--color-tertiary)]">Event log</h2>
              <p className="text-xs text-[#8c9bb8]">{feed.length} events recorded</p>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setFeedFilter("all")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  feedFilter === "all" ? "bg-[var(--color-tertiary)] text-white" : "bg-[#f0f3fb] text-[#64708b] hover:bg-[#e2e9f5]"
                }`}
              >
                All
              </button>
              {(Object.entries(EVENT_CONFIG) as [EventType, (typeof EVENT_CONFIG)[EventType]][])
                .filter(([type]) => getStatCount(stats, type) > 0)
                .map(([type, conf]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFeedFilter(feedFilter === type ? "all" : type)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                      feedFilter === type ? "bg-[var(--color-tertiary)] text-white" : "bg-[#f0f3fb] text-[#64708b] hover:bg-[#e2e9f5]"
                    }`}
                  >
                    {conf.emoji} {conf.label}
                  </button>
                ))}
            </div>
          </div>

          {statsQuery.isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-[#9aaac4]">Loading events...</div>
          ) : filteredFeed.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#dce3f2] py-12 text-center">
              <p className="text-3xl">📋</p>
              <p className="mt-2 text-sm font-semibold text-[#9aaac4]">No events yet</p>
              <p className="text-xs text-[#b0bcd6]">Use the quick actions to log match events.</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredFeed.map((item) => {
                const conf = EVENT_CONFIG[item.type];
                const isHome = item.side === "Home";
                return (
                  <div
                    key={item.id}
                    className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                      isHome
                        ? "border-[#dbe8ff] bg-[#f5f8ff] hover:border-[#c8d9ff]"
                        : "border-[#d1fae5] bg-[#f0fdf4] hover:border-[#a7f3d0]"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-full text-xs font-bold ${
                        isHome ? "bg-[var(--color-primary)] text-white" : "bg-emerald-500 text-white"
                      }`}
                    >
                      {item.minute != null ? (
                        <span className="text-[10px] leading-none">{item.minute}&apos;</span>
                      ) : (
                        <span className="text-sm leading-none">{conf.emoji}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs">{conf.emoji}</span>
                        <span className="text-xs font-semibold text-[#64708b]">{conf.label}</span>
                        <span className={`text-xs font-medium ${isHome ? "text-[var(--color-primary)]" : "text-emerald-600"}`}>
                          · {isHome ? homeTeamName : awayTeamName}
                        </span>
                      </div>
                      <p className="truncate text-sm font-semibold text-[var(--color-tertiary)]">{item.label}</p>
                      {item.sub && <p className="truncate text-xs text-[#9aaac4]">{item.sub}</p>}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate({ type: item.type, id: item.id })}
                      disabled={deleteMutation.isPending}
                      className="shrink-0 rounded-lg p-1.5 text-[#c8d0e0] opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                      title="Remove"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
