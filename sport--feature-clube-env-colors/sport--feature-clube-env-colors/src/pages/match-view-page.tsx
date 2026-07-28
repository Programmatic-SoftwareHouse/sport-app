import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  ClipboardEdit,
  Flag,
  MapPin,
  Shield,
  Target,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { usePageTitle } from "@/hooks/use-page-title";
import { matchesService } from "@/services/matches.service";
import { matchStatsService } from "@/services/match-stats.service";
import type {
  MatchRecord,
  MatchStatsData,
  MatchGoalRecord,
  MatchCardRecord,
  MatchSubstitutionRecord,
  MatchStatBase,
} from "@/services/api/swagger-contract";

/* ─── helpers ─────────────────────────────────────────────── */
const formatDate = (v: string | null | undefined) => {
  if (!v) return "Unknown";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "Unknown" : d.toLocaleString();
};
const getTeamName = (team: MatchRecord["homeTeam"], fallback: string) =>
  team?.name?.trim() ? team.name : fallback;
const countBySide = (items: { side?: string | null }[] | undefined) => ({
  home: items?.filter((i) => i.side === "Home").length ?? 0,
  away: items?.filter((i) => i.side === "Away").length ?? 0,
});

/* ─── event types ──────────────────────────────────────────── */
type EventKind =
  | "goal" | "shot" | "shotOnGoal" | "pass" | "save"
  | "yellowCard" | "redCard" | "corner" | "offside"
  | "penalty" | "freeKick" | "duel" | "substitution";

type TimelineEvent = {
  id: string;
  kind: EventKind;
  side: "Home" | "Away";
  minute: number;
  primary: string;
  secondary?: string;
  badge?: string;
};

const EVENT_META: Record<EventKind, { emoji: string; label: string; homeColor: string; awayColor: string }> = {
  goal:         { emoji: "⚽", label: "Goal",         homeColor: "bg-blue-600",   awayColor: "bg-emerald-600" },
  shot:         { emoji: "🎯", label: "Shot",         homeColor: "bg-blue-400",   awayColor: "bg-emerald-400" },
  shotOnGoal:   { emoji: "🥅", label: "On Target",    homeColor: "bg-indigo-500", awayColor: "bg-teal-500" },
  pass:         { emoji: "🔄", label: "Pass",         homeColor: "bg-sky-500",    awayColor: "bg-cyan-500" },
  save:         { emoji: "🧤", label: "Save",         homeColor: "bg-violet-500", awayColor: "bg-purple-500" },
  yellowCard:   { emoji: "🟡", label: "Yellow Card",  homeColor: "bg-amber-500",  awayColor: "bg-amber-500" },
  redCard:      { emoji: "🔴", label: "Red Card",     homeColor: "bg-red-600",    awayColor: "bg-red-600" },
  corner:       { emoji: "🚩", label: "Corner",       homeColor: "bg-teal-500",   awayColor: "bg-teal-500" },
  offside:      { emoji: "🚫", label: "Offside",      homeColor: "bg-rose-400",   awayColor: "bg-rose-400" },
  penalty:      { emoji: "⚡", label: "Penalty",      homeColor: "bg-yellow-500", awayColor: "bg-yellow-500" },
  freeKick:     { emoji: "🦵", label: "Free Kick",    homeColor: "bg-pink-500",   awayColor: "bg-pink-500" },
  duel:         { emoji: "⚔️",  label: "Duel",         homeColor: "bg-orange-500", awayColor: "bg-orange-500" },
  substitution: { emoji: "🔃", label: "Substitution", homeColor: "bg-cyan-600",   awayColor: "bg-cyan-600" },
};

function buildTimeline(stats: MatchStatsData): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  const push = (
    kind: EventKind,
    items: (MatchStatBase | MatchGoalRecord | MatchCardRecord | MatchSubstitutionRecord)[],
    labelFn: (i: typeof items[0]) => { primary: string; secondary?: string; badge?: string },
  ) => {
    for (const item of items) {
      const side = (item as MatchStatBase).side;
      if (side !== "Home" && side !== "Away") continue;
      const minute = (item as MatchStatBase).minute ?? 0;
      const { primary, secondary, badge } = labelFn(item);
      events.push({ id: item.id, kind, side, minute, primary, secondary, badge });
    }
  };

  push("goal", stats.goals ?? [], (i) => {
    const g = i as MatchGoalRecord;
    return {
      primary: g.playerName ?? "Unknown scorer",
      secondary: g.assistPlayerName ? `Assist: ${g.assistPlayerName}` : undefined,
      badge: g.goalType ?? undefined,
    };
  });
  push("yellowCard", stats.yellowCards ?? [], (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player", secondary: (i as MatchCardRecord).reason ?? undefined }));
  push("redCard",    stats.redCards ?? [],    (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player", secondary: (i as MatchCardRecord).reason ?? undefined }));
  push("shot",       stats.shots ?? [],       (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("shotOnGoal", stats.shotsOnGoal ?? [], (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("save",       stats.saves ?? [],       (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("pass",       stats.passes ?? [],      (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("corner",     stats.corners ?? [],     (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("offside",    stats.offsides ?? [],    (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("penalty",    stats.penalties ?? [],   (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("freeKick",   stats.freeKicks ?? [],   (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));
  push("duel",       stats.duels ?? [],       (i) => ({ primary: (i as MatchStatBase).playerName ?? "Unknown player" }));

  for (const sub of stats.substitutions ?? []) {
    const side = sub.side;
    if (side !== "Home" && side !== "Away") continue;
    events.push({
      id: sub.id,
      kind: "substitution",
      side,
      minute: sub.minute ?? 0,
      primary: `${sub.playerInName ?? "?"} ↔ ${sub.playerOutName ?? "?"}`,
    });
  }

  return events.sort((a, b) => a.minute - b.minute);
}

/* ─── Stat bar row ─────────────────────────────────────────── */
const StatRow = ({ label, emoji, home, away }: { label: string; emoji: string; home: number; away: number }) => {
  const total = home + away;
  const hp = total === 0 ? 50 : Math.round((home / total) * 100);
  const ap = 100 - hp;
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="w-6 text-right text-sm font-bold text-blue-600">{home}</span>
      <div className="flex flex-1 overflow-hidden rounded-full">
        <div className="h-2 rounded-l-full bg-blue-500 transition-all" style={{ width: `${hp}%` }} />
        <div className="h-2 rounded-r-full bg-emerald-500 transition-all" style={{ width: `${ap}%` }} />
      </div>
      <span className="w-6 text-left text-sm font-bold text-emerald-600">{away}</span>
      <span className="w-20 text-center text-xs text-[#9aaac4]">
        {emoji} {label}
      </span>
    </div>
  );
};

/* ─── Pitch heatmap bar ────────────────────────────────────── */
const PitchBar = ({ events }: { events: TimelineEvent[] }) => {
  const MAX_MIN = 90;
  const markers = events.filter((e) => e.minute <= MAX_MIN);
  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="relative h-10 overflow-hidden rounded-xl border border-[#dce3f2] bg-[#f8fafd]">
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#dce3f2]" />
        <div className="absolute inset-x-[50%] top-0 h-full w-px bg-[#dce3f2]" />
        <span className="absolute left-1.5 top-1 text-[9px] font-bold text-[#b0bcd6]">0&apos;</span>
        <span className="absolute left-1/2 top-1 -translate-x-1/2 text-[9px] font-bold text-[#b0bcd6]">45&apos;</span>
        <span className="absolute right-1.5 top-1 text-[9px] font-bold text-[#b0bcd6]">90&apos;</span>
        {markers.map((ev) => {
          const x = (ev.minute / MAX_MIN) * 100;
          const isHome = ev.side === "Home";
          const meta = EVENT_META[ev.kind];
          return (
            <div
              key={ev.id}
              className="group absolute -translate-x-1/2 cursor-default"
              style={{ left: `${x}%`, top: isHome ? "2px" : undefined, bottom: isHome ? undefined : "2px" }}
              title={`${meta.label} — ${ev.primary} (${ev.minute}')`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] shadow-sm ring-1 ring-white ${
                  isHome ? meta.homeColor : meta.awayColor
                } text-white`}
              >
                {meta.emoji}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between px-1 text-[10px] text-[#b0bcd6]">
        <span className="font-medium">First Half</span>
        <span className="font-medium">Second Half</span>
      </div>
    </div>
  );
};

/* ─── Timeline row ─────────────────────────────────────────── */
const TimelineRow = ({
  event,
  side,
  homeTeamName,
  awayTeamName,
}: {
  event: TimelineEvent;
  side: "Home" | "Away";
  homeTeamName: string;
  awayTeamName: string;
}) => {
  const meta = EVENT_META[event.kind];
  const isHome = side === "Home";
  const colorCls = isHome ? meta.homeColor : meta.awayColor;

  const card = (
    <div
      className={`flex max-w-[200px] flex-col gap-0.5 rounded-xl border p-2.5 text-left shadow-sm ${
        isHome
          ? "border-[#dbe8ff] bg-[#f5f8ff]"
          : "border-[#d1fae5] bg-[#f0fdf4]"
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] text-white ${colorCls}`}
        >
          {meta.emoji}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#9aaac4]">
          {meta.label}
        </span>
      </div>
      <p className="text-xs font-bold leading-tight text-[var(--color-tertiary)] truncate max-w-[180px]">
        {event.primary}
      </p>
      {event.secondary && (
        <p className="truncate text-[10px] text-[#9aaac4] max-w-[180px]">{event.secondary}</p>
      )}
      {event.badge && (
        <span className="mt-0.5 w-fit rounded-full bg-white px-2 py-px text-[9px] font-semibold text-[#64708b] border border-[#e2e9f5]">
          {event.badge}
        </span>
      )}
    </div>
  );

  if (isHome) {
    return (
      <div className="flex items-center justify-end gap-0">
        {card}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-start gap-0">
      {card}
    </div>
  );
};

/* ─── Main page ────────────────────────────────────────────── */
const FILTER_OPTIONS: { value: EventKind | "all"; label: string; emoji: string }[] = [
  { value: "all",         label: "All",         emoji: "📋" },
  { value: "goal",        label: "Goals",       emoji: "⚽" },
  { value: "shot",        label: "Shots",       emoji: "🎯" },
  { value: "shotOnGoal",  label: "On Target",   emoji: "🥅" },
  { value: "yellowCard",  label: "Yellow",      emoji: "🟡" },
  { value: "redCard",     label: "Red",         emoji: "🔴" },
  { value: "substitution",label: "Subs",        emoji: "🔃" },
  { value: "corner",      label: "Corners",     emoji: "🚩" },
  { value: "penalty",     label: "Penalties",   emoji: "⚡" },
  { value: "freeKick",    label: "Free Kicks",  emoji: "🦵" },
];

export const MatchViewPage = () => {
  usePageTitle("Match Details");
  const navigate = useNavigate();
  const { matchId } = useParams<{ matchId: string }>();
  const [timelineFilter, setTimelineFilter] = useState<EventKind | "all">("all");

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

  if (!matchId) return <EmptyState title="No match selected" description="Return to matches and select a valid match." />;
  if (matchQuery.isLoading) return <PageLoader label="Loading match details..." />;
  if (matchQuery.isError || !matchQuery.data?.data) {
    return (
      <EmptyState
        title="Could not load match"
        description="The match may not exist or you may not have permission to view it."
        actionLabel="Back to Matches"
        onAction={() => navigate("/matches")}
      />
    );
  }

  const match = matchQuery.data.data;
  const stats: MatchStatsData = (statsQuery.data?.data as MatchStatsData | null) ?? {};

  const homeTeamName = getTeamName(match.homeTeam, "Home Team");
  const awayTeamName = getTeamName(match.awayTeam, "Away Team");
  const hasScore = typeof match.homeScore === "number" && typeof match.awayScore === "number";
  const isCompleted = hasScore || (match.endsAtUtc ? new Date(match.endsAtUtc).getTime() < Date.now() : false);

  const goals        = countBySide(stats.goals);
  const shots        = countBySide(stats.shots);
  const shotsOnGoal  = countBySide(stats.shotsOnGoal);
  const passes       = countBySide(stats.passes);
  const saves        = countBySide(stats.saves);
  const yellowCards  = countBySide(stats.yellowCards);
  const redCards     = countBySide(stats.redCards);
  const corners      = countBySide(stats.corners);
  const fouls = {
    home: (stats.yellowCards?.filter((c) => c.side === "Home").length ?? 0) + (stats.redCards?.filter((c) => c.side === "Home").length ?? 0),
    away: (stats.yellowCards?.filter((c) => c.side === "Away").length ?? 0) + (stats.redCards?.filter((c) => c.side === "Away").length ?? 0),
  };

  const comparisonData = [
    { stat: "Goals",      Home: goals.home,       Away: goals.away },
    { stat: "Shots",      Home: shots.home,       Away: shots.away },
    { stat: "On Target",  Home: shotsOnGoal.home, Away: shotsOnGoal.away },
    { stat: "Passes",     Home: passes.home,      Away: passes.away },
    { stat: "Saves",      Home: saves.home,       Away: saves.away },
    { stat: "Corners",    Home: corners.home,     Away: corners.away },
  ];

  const goalTypeData = (() => {
    const counts: Record<string, number> = {};
    for (const g of stats.goals ?? []) counts[g.goalType ?? "Unknown"] = (counts[g.goalType ?? "Unknown"] ?? 0) + 1;
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  })();
  const goalTypeColors = ["#3b82f6", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#06b6d4"];

  const radarData = [
    { stat: "Goals",   Home: goals.home,                    Away: goals.away },
    { stat: "Shots",   Home: Math.min(shots.home, 20),      Away: Math.min(shots.away, 20) },
    { stat: "Passes",  Home: Math.min(passes.home, 50),     Away: Math.min(passes.away, 50) },
    { stat: "Saves",   Home: saves.home,                    Away: saves.away },
    { stat: "Corners", Home: corners.home,                  Away: corners.away },
    { stat: "Fouls",   Home: fouls.home,                    Away: fouls.away },
  ];

  const allEvents   = buildTimeline(stats);
  const hasTimeline = allEvents.length > 0;

  const visibleEvents =
    timelineFilter === "all" ? allEvents : allEvents.filter((e) => e.kind === timelineFilter);

  const firstHalf  = visibleEvents.filter((e) => e.minute <= 45);
  const secondHalf = visibleEvents.filter((e) => e.minute > 45);

  const minutesWithEvents = [...new Set(visibleEvents.map((e) => e.minute))].sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* nav */}
      <div className="flex items-center gap-3">
        <Button variant="outline" className="gap-2" onClick={() => navigate("/matches")}>
          <ArrowLeft size={14} />
          Matches
        </Button>
        <Button
          className="ml-auto gap-2 bg-[var(--color-secondary)] text-white hover:bg-[#be1727]"
          onClick={() => navigate(`/matches/${matchId}/stats/edit`)}
        >
          <ClipboardEdit size={14} />
          Edit Stats
        </Button>
      </div>

      {/* hero */}
      <section className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-8 text-white">
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }} />
        <div className="relative">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isCompleted ? "bg-emerald-500 text-white" : "bg-amber-400 text-[#1a2740]"}`}>
              {isCompleted ? "Completed" : "Upcoming"}
            </span>
            {match.isExternalOpponent && (
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">External</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <div className="flex-1 text-center">
              <p className="text-2xl font-bold">{homeTeamName}</p>
              <p className="mt-1 text-[10px] uppercase tracking-widest text-[#8aabcf]">Home</p>
            </div>
            <div className="shrink-0 rounded-2xl bg-white/10 px-8 py-4 text-center">
              {hasScore ? (
                <p className="text-4xl font-black tabular-nums tracking-tight">
                  {match.homeScore} <span className="text-[#8aabcf]">—</span> {match.awayScore}
                </p>
              ) : (
                <p className="text-2xl font-bold text-white/60">vs</p>
              )}
            </div>
            <div className="flex-1 text-center">
              <p className="text-2xl font-bold">{awayTeamName}</p>
              <p className="mt-1 text-[10px] uppercase tracking-widest text-[#8aabcf]">Away</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-4 text-sm text-[#8aabcf]">
            {match.scheduledAtUtc && (
              <span className="flex items-center gap-1.5"><CalendarDays size={13} />{formatDate(match.scheduledAtUtc)}</span>
            )}
            {match.location && (
              <span className="flex items-center gap-1.5"><MapPin size={13} />{match.location}</span>
            )}
          </div>
          {match.notes && (
            <p className="mt-3 max-w-xl rounded-xl bg-white/5 px-4 py-2 text-sm text-white/70">{match.notes}</p>
          )}
        </div>
      </section>

      {statsQuery.isLoading ? (
        <div className="flex items-center justify-center py-10 text-sm text-[#9aaac4]">
          <Activity size={16} className="mr-2 animate-pulse" />
          Loading stats…
        </div>
      ) : (
        <>
          {/* stat summary rows */}
          <section className="rounded-2xl border border-[#e2e9f5] bg-white px-6 py-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--color-tertiary)]">Match statistics</h2>
              <div className="flex items-center gap-3 text-xs text-[#9aaac4]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />{homeTeamName}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />{awayTeamName}
                </span>
              </div>
            </div>
            <div className="space-y-0.5">
              <StatRow emoji="⚽" label="Goals"       home={goals.home}       away={goals.away} />
              <StatRow emoji="🎯" label="Shots"       home={shots.home}       away={shots.away} />
              <StatRow emoji="🥅" label="On Target"   home={shotsOnGoal.home} away={shotsOnGoal.away} />
              <StatRow emoji="🔄" label="Passes"      home={passes.home}      away={passes.away} />
              <StatRow emoji="🧤" label="Saves"       home={saves.home}       away={saves.away} />
              <StatRow emoji="🚩" label="Corners"     home={corners.home}     away={corners.away} />
              <StatRow emoji="🟡" label="Yellow cards" home={yellowCards.home} away={yellowCards.away} />
              <StatRow emoji="🔴" label="Red cards"   home={redCards.home}    away={redCards.away} />
            </div>
          </section>

          {/* charts */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="col-span-1 rounded-2xl border border-[#e2e9f5] bg-white p-5 lg:col-span-2">
              <p className="mb-1 text-sm font-semibold text-[var(--color-tertiary)]">Home vs Away comparison</p>
              <p className="mb-4 text-xs text-[#8c9bb8]">Side-by-side stat breakdown</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={comparisonData} layout="vertical" margin={{ top: 0, right: 10, left: 50, bottom: 0 }} barSize={10}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f3fb" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: "#9aaac4" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="stat" tick={{ fontSize: 11, fill: "#64708b" }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2e9f5", fontSize: "12px" }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Home" fill="#3b82f6" radius={[0, 3, 3, 0]} />
                  <Bar dataKey="Away" fill="#10b981" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
              <p className="mb-1 text-sm font-semibold text-[var(--color-tertiary)]">Performance radar</p>
              <p className="mb-4 text-xs text-[#8c9bb8]">Overall shape comparison</p>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData} margin={{ top: 0, right: 20, bottom: 0, left: 20 }}>
                  <PolarGrid stroke="#f0f3fb" />
                  <PolarAngleAxis dataKey="stat" tick={{ fontSize: 10, fill: "#64708b" }} />
                  <PolarRadiusAxis tick={false} axisLine={false} />
                  <Radar name={homeTeamName} dataKey="Home" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                  <Radar name={awayTeamName} dataKey="Away" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {goalTypeData.length > 0 && (
            <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
              <p className="mb-1 text-sm font-semibold text-[var(--color-tertiary)]">Goal types</p>
              <p className="mb-4 text-xs text-[#8c9bb8]">Breakdown by scoring method</p>
              <div className="flex flex-wrap items-center gap-6">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie data={goalTypeData} cx="50%" cy="50%" innerRadius={40} outerRadius={72} paddingAngle={3} dataKey="value">
                      {goalTypeData.map((entry, i) => <Cell key={entry.name} fill={goalTypeColors[i % goalTypeColors.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2e9f5", fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-col gap-2">
                  {goalTypeData.map((entry, i) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: goalTypeColors[i % goalTypeColors.length] }} />
                      <span className="text-xs text-[#64708b]">{entry.name}</span>
                      <span className="ml-auto pl-4 text-sm font-bold text-[var(--color-tertiary)]">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ── MODERN EVENT TIMELINE ──────────────────────────────── */}
          <section className="rounded-2xl border border-[#e2e9f5] bg-white overflow-hidden">
            {/* header */}
            <div className="border-b border-[#f0f3fb] px-6 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-tertiary)]">Match timeline</h2>
                  <p className="text-xs text-[#8c9bb8]">{allEvents.length} events · hover markers for detail</p>
                </div>
                {/* filter pills */}
                <div className="flex flex-wrap gap-1.5">
                  {FILTER_OPTIONS.filter((f) => {
                    if (f.value === "all") return true;
                    return allEvents.some((e) => e.kind === f.value);
                  }).map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => setTimelineFilter(f.value)}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        timelineFilter === f.value
                          ? "bg-[var(--color-tertiary)] text-white"
                          : "bg-[#f0f3fb] text-[#64708b] hover:bg-[#e2e9f5]"
                      }`}
                    >
                      <span>{f.emoji}</span>
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!hasTimeline ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-4xl">📋</p>
                <p className="mt-3 text-sm font-semibold text-[#9aaac4]">No events recorded yet</p>
                <p className="mt-1 text-xs text-[#b0bcd6]">Use Edit Stats to log goals, cards and more.</p>
                <Button
                  variant="outline"
                  className="mt-4 gap-2"
                  onClick={() => navigate(`/matches/${matchId}/stats/edit`)}
                >
                  <ClipboardEdit size={13} />
                  Log events
                </Button>
              </div>
            ) : (
              <div className="px-6 py-5 space-y-6">
                {/* pitch heatmap */}
                <PitchBar events={allEvents} />

                {/* team header row */}
                <div className="grid grid-cols-[1fr_64px_1fr] items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-blue-500" />
                    <span className="text-sm font-bold text-[var(--color-tertiary)]">{homeTeamName}</span>
                  </div>
                  <div className="text-center text-[10px] font-bold uppercase tracking-widest text-[#b0bcd6]">MIN</div>
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-sm font-bold text-[var(--color-tertiary)]">{awayTeamName}</span>
                    <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  </div>
                </div>

                {visibleEvents.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#b0bcd6]">No events match this filter.</p>
                ) : (
                  <div className="relative">
                    {/* center vertical line */}
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#e9eef8]" />

                    {/* First half */}
                    {firstHalf.length > 0 && (
                      <>
                        <div className="relative z-10 my-3 flex items-center gap-3">
                          <div className="h-px flex-1 bg-[#e9eef8]" />
                          <span className="rounded-full border border-[#e2e9f5] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#9aaac4]">
                            First Half
                          </span>
                          <div className="h-px flex-1 bg-[#e9eef8]" />
                        </div>
                        {minutesWithEvents
                          .filter((m) => m <= 45)
                          .map((min) => {
                            const atMin = visibleEvents.filter((e) => e.minute === min);
                            const homeEvs = atMin.filter((e) => e.side === "Home");
                            const awayEvs = atMin.filter((e) => e.side === "Away");
                            return (
                              <div key={min} className="mb-3 grid grid-cols-[1fr_64px_1fr] items-start gap-2">
                                {/* home side */}
                                <div className="flex flex-col items-end gap-1.5">
                                  {homeEvs.map((ev) => (
                                    <TimelineRow key={ev.id} event={ev} side="Home" homeTeamName={homeTeamName} awayTeamName={awayTeamName} />
                                  ))}
                                </div>

                                {/* minute badge */}
                                <div className="relative z-10 flex justify-center pt-1">
                                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#e2e9f5] bg-white text-xs font-bold text-[var(--color-tertiary)] shadow-sm">
                                    {min}&apos;
                                  </span>
                                </div>

                                {/* away side */}
                                <div className="flex flex-col items-start gap-1.5">
                                  {awayEvs.map((ev) => (
                                    <TimelineRow key={ev.id} event={ev} side="Away" homeTeamName={homeTeamName} awayTeamName={awayTeamName} />
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                      </>
                    )}

                    {/* Half time divider */}
                    {firstHalf.length > 0 && secondHalf.length > 0 && (
                      <div className="relative z-10 my-4 flex items-center gap-3">
                        <div className="h-px flex-1 bg-[#e9eef8]" />
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-600">
                          ⏸ Half Time
                        </span>
                        <div className="h-px flex-1 bg-[#e9eef8]" />
                      </div>
                    )}

                    {/* Second half */}
                    {secondHalf.length > 0 && (
                      <>
                        {firstHalf.length === 0 && (
                          <div className="relative z-10 my-3 flex items-center gap-3">
                            <div className="h-px flex-1 bg-[#e9eef8]" />
                            <span className="rounded-full border border-[#e2e9f5] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#9aaac4]">
                              Second Half
                            </span>
                            <div className="h-px flex-1 bg-[#e9eef8]" />
                          </div>
                        )}
                        {minutesWithEvents
                          .filter((m) => m > 45)
                          .map((min) => {
                            const atMin = visibleEvents.filter((e) => e.minute === min);
                            const homeEvs = atMin.filter((e) => e.side === "Home");
                            const awayEvs = atMin.filter((e) => e.side === "Away");
                            return (
                              <div key={min} className="mb-3 grid grid-cols-[1fr_64px_1fr] items-start gap-2">
                                <div className="flex flex-col items-end gap-1.5">
                                  {homeEvs.map((ev) => (
                                    <TimelineRow key={ev.id} event={ev} side="Home" homeTeamName={homeTeamName} awayTeamName={awayTeamName} />
                                  ))}
                                </div>
                                <div className="relative z-10 flex justify-center pt-1">
                                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#e2e9f5] bg-white text-xs font-bold text-[var(--color-tertiary)] shadow-sm">
                                    {min}&apos;
                                  </span>
                                </div>
                                <div className="flex flex-col items-start gap-1.5">
                                  {awayEvs.map((ev) => (
                                    <TimelineRow key={ev.id} event={ev} side="Away" homeTeamName={homeTeamName} awayTeamName={awayTeamName} />
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                      </>
                    )}

                    {/* Full time */}
                    {isCompleted && (
                      <div className="relative z-10 mt-4 flex items-center gap-3">
                        <div className="h-px flex-1 bg-[#e9eef8]" />
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-600">
                          {hasScore ? `✅ Full Time  ${match.homeScore} — ${match.awayScore}` : "✅ Full Time"}
                        </span>
                        <div className="h-px flex-1 bg-[#e9eef8]" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
