import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock3, Eye, MapPin, Pencil, Plus, Search, Trash2, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import type { MatchCreateRequest, MatchRecord, MatchUpdateRequest, TeamRecord } from "@/services/api/swagger-contract";
import { matchesService } from "@/services/matches.service";
import { teamsService } from "@/services/teams.service";

const statusOptions = [
  { value: "All", label: "All matches" },
  { value: "Upcoming", label: "Upcoming" },
  { value: "Completed", label: "Completed" },
];

const matchFormSchema = z
  .object({
    homeTeamId: z.string().min(1, "Home team is required"),
    awayTeamId: z.string().min(1, "Away team is required"),
    scheduledAtLocal: z.string().min(1, "Schedule is required"),
    endsAtLocal: z.string().optional(),
    location: z.string().max(120, "Location is too long").optional(),
    notes: z.string().max(500, "Notes is too long").optional(),
    isExternalOpponent: z.boolean(),
    externalOpponentName: z.string().max(80, "External opponent name is too long").optional(),
    homeScore: z.string().optional(),
    awayScore: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.homeTeamId === value.awayTeamId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["awayTeamId"],
        message: "Away team must be different from home team.",
      });
    }

    const scheduledAt = new Date(value.scheduledAtLocal);
    if (Number.isNaN(scheduledAt.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduledAtLocal"],
        message: "Schedule is invalid.",
      });
    }

    if (value.endsAtLocal) {
      const endsAt = new Date(value.endsAtLocal);
      if (Number.isNaN(endsAt.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["endsAtLocal"],
          message: "End date is invalid.",
        });
      }
      if (!Number.isNaN(scheduledAt.getTime()) && !Number.isNaN(endsAt.getTime()) && endsAt < scheduledAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["endsAtLocal"],
          message: "End date must be after schedule.",
        });
      }
    }

    if (value.isExternalOpponent && !value.externalOpponentName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["externalOpponentName"],
        message: "External opponent name is required when enabled.",
      });
    }
  });

type MatchFormValues = z.infer<typeof matchFormSchema>;

const defaultMatchFormValues: MatchFormValues = {
  homeTeamId: "",
  awayTeamId: "",
  scheduledAtLocal: "",
  endsAtLocal: "",
  location: "",
  notes: "",
  isExternalOpponent: false,
  externalOpponentName: "",
  homeScore: "",
  awayScore: "",
};

const toLocalInput = (value: string | null | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (input: number) => input.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString();
};

const parseNullableScore = (value: string | undefined) => {
  if (!value?.trim()) return null;
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0) {
    return null;
  }
  return Math.floor(parsed);
};

const getTeamName = (team: MatchRecord["homeTeam"], fallback: string) => {
  if (team?.name && team.name.trim()) {
    return team.name;
  }
  return fallback;
};

const isCompletedMatch = (match: MatchRecord) => {
  if (typeof match.homeScore === "number" && typeof match.awayScore === "number") {
    return true;
  }
  if (match.endsAtUtc) {
    const endsAt = new Date(match.endsAtUtc);
    if (!Number.isNaN(endsAt.getTime())) {
      return endsAt.getTime() < Date.now();
    }
  }
  return false;
};

const getTeamNameById = (teamId: string, teamsById: Map<string, TeamRecord>) => teamsById.get(teamId)?.name ?? null;

const resolveTeamId = (team: MatchRecord["homeTeam"], teamOptions: TeamRecord[]) => {
  if (team?.teamId && teamOptions.some((candidate) => candidate.id === team.teamId)) {
    return team.teamId;
  }

  if (team?.name) {
    const byName = teamOptions.find((candidate) => candidate.name.trim().toLowerCase() === team.name!.trim().toLowerCase());
    if (byName) return byName.id;
  }

  return "";
};

const toCreatePayload = (clubId: string, values: MatchFormValues, teamsById: Map<string, TeamRecord>): MatchCreateRequest => ({
  clubId,
  homeTeam: {
    teamId: values.homeTeamId,
    name: getTeamNameById(values.homeTeamId, teamsById),
    players: [],
  },
  awayTeam: {
    teamId: values.awayTeamId,
    name: getTeamNameById(values.awayTeamId, teamsById),
    players: [],
  },
  isExternalOpponent: values.isExternalOpponent,
  externalOpponentName: values.isExternalOpponent ? values.externalOpponentName?.trim() || null : null,
  scheduledAtUtc: new Date(values.scheduledAtLocal).toISOString(),
  endsAtUtc: values.endsAtLocal ? new Date(values.endsAtLocal).toISOString() : null,
  location: values.location?.trim() || null,
  notes: values.notes?.trim() || null,
  homeFormationId: null,
  awayFormationId: null,
  homeSquadId: null,
  awaySquadId: null,
  homeScore: parseNullableScore(values.homeScore),
  awayScore: parseNullableScore(values.awayScore),
});

const toUpdatePayload = (values: MatchFormValues, teamsById: Map<string, TeamRecord>): MatchUpdateRequest => ({
  homeTeam: {
    teamId: values.homeTeamId,
    name: getTeamNameById(values.homeTeamId, teamsById),
    players: [],
  },
  awayTeam: {
    teamId: values.awayTeamId,
    name: getTeamNameById(values.awayTeamId, teamsById),
    players: [],
  },
  isExternalOpponent: values.isExternalOpponent,
  externalOpponentName: values.isExternalOpponent ? values.externalOpponentName?.trim() || null : null,
  scheduledAtUtc: new Date(values.scheduledAtLocal).toISOString(),
  endsAtUtc: values.endsAtLocal ? new Date(values.endsAtLocal).toISOString() : null,
  location: values.location?.trim() || null,
  notes: values.notes?.trim() || null,
  homeFormationId: null,
  awayFormationId: null,
  homeSquadId: null,
  awaySquadId: null,
  homeScore: parseNullableScore(values.homeScore),
  awayScore: parseNullableScore(values.awayScore),
});

export const MatchesPage = () => {
  usePageTitle("Matches");
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<MatchRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MatchRecord | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const createForm = useForm<MatchFormValues>({
    resolver: zodResolver(matchFormSchema),
    defaultValues: defaultMatchFormValues,
  });
  const editForm = useForm<MatchFormValues>({
    resolver: zodResolver(matchFormSchema),
    defaultValues: defaultMatchFormValues,
  });

  const matchesQuery = useQuery({
    queryKey: ["matches", "list", selectedClubId],
    queryFn: () => matchesService.getMatches(),
    enabled: Boolean(selectedClubId),
  });
  const teamsQuery = useQuery({
    queryKey: ["teams", "list", selectedClubId],
    queryFn: () => teamsService.getTeams(),
    enabled: Boolean(selectedClubId),
  });

  const availableTeams = useMemo(() => {
    const allTeams = teamsQuery.data?.data ?? [];
    return allTeams.filter((team) => {
      const isForSelectedClub = !selectedClubId || team.club?.id === selectedClubId;
      return isForSelectedClub && team.isActive !== false;
    });
  }, [selectedClubId, teamsQuery.data?.data]);

  const teamsById = useMemo(() => new Map(availableTeams.map((team) => [team.id, team])), [availableTeams]);
  const teamOptions = useMemo(
    () =>
      availableTeams.map((team) => ({
        value: team.id,
        label: team.group?.name ? `${team.name} (${team.group.name})` : team.name,
      })),
    [availableTeams],
  );

  const createMutation = useMutation({
    mutationFn: (values: MatchFormValues) => matchesService.createMatch(toCreatePayload(selectedClubId!, values, teamsById)),
    onSuccess: (response) => {
      pushToast(response.message ?? "Match created successfully.", "success");
      setIsCreateModalOpen(false);
      createForm.reset(defaultMatchFormValues);
      void queryClient.invalidateQueries({ queryKey: ["matches", "list", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const updateMutation = useMutation({
    mutationFn: (values: MatchFormValues) => matchesService.updateMatch(editTarget!.id, toUpdatePayload(values, teamsById)),
    onSuccess: (response) => {
      pushToast(response.message ?? "Match updated successfully.", "success");
      setEditTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["matches", "list", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => matchesService.deleteMatch(id),
    onSuccess: (response) => {
      pushToast(response.message ?? "Match deleted successfully.", "success");
      setDeleteTarget(null);
      setDeleteConfirmInput("");
      void queryClient.invalidateQueries({ queryKey: ["matches", "list", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const matches = matchesQuery.data?.data ?? [];
  const filteredMatches = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return matches.filter((match) => {
      const homeName = getTeamName(match.homeTeam, "Home team");
      const awayName = getTeamName(match.awayTeam, "Away team");
      const location = match.location ?? "";
      const notes = match.notes ?? "";
      const matchesSearch =
        normalizedSearch.length === 0 ||
        homeName.toLowerCase().includes(normalizedSearch) ||
        awayName.toLowerCase().includes(normalizedSearch) ||
        location.toLowerCase().includes(normalizedSearch) ||
        notes.toLowerCase().includes(normalizedSearch);

      const isCompleted = isCompletedMatch(match);
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Completed" && isCompleted) ||
        (statusFilter === "Upcoming" && !isCompleted);

      return matchesSearch && matchesStatus;
    });
  }, [matches, searchQuery, statusFilter]);

  const completedCount = useMemo(() => matches.filter((match) => isCompletedMatch(match)).length, [matches]);
  const upcomingCount = matches.length - completedCount;

  const scoredMatches = useMemo(
    () => matches.filter((m): m is MatchRecord & { homeScore: number; awayScore: number } => typeof m.homeScore === "number" && typeof m.awayScore === "number"),
    [matches],
  );

  const matchResultsData = useMemo(() => {
    const homeWins = scoredMatches.filter((m) => m.homeScore > m.awayScore).length;
    const draws = scoredMatches.filter((m) => m.homeScore === m.awayScore).length;
    const awayWins = scoredMatches.filter((m) => m.homeScore < m.awayScore).length;
    return [
      { name: "Home wins", value: homeWins, color: "var(--color-primary)" },
      { name: "Draws", value: draws, color: "#f59e0b" },
      { name: "Away wins", value: awayWins, color: "#10b981" },
    ].filter((item) => item.value > 0);
  }, [scoredMatches]);

  const goalsData = useMemo(
    () =>
      scoredMatches.slice(-8).map((m) => ({
        match: `${getTeamName(m.homeTeam, "H")} vs ${getTeamName(m.awayTeam, "A")}`,
        shortMatch: `${getTeamName(m.homeTeam, "H").slice(0, 8)} v ${getTeamName(m.awayTeam, "A").slice(0, 8)}`,
        Home: m.homeScore,
        Away: m.awayScore,
      })),
    [scoredMatches],
  );

  const timelineData = useMemo(() => {
    const countByMonth: Record<string, { Completed: number; Upcoming: number }> = {};
    for (const m of matches) {
      if (!m.scheduledAtUtc) continue;
      const date = new Date(m.scheduledAtUtc);
      if (Number.isNaN(date.getTime())) continue;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!countByMonth[key]) countByMonth[key] = { Completed: 0, Upcoming: 0 };
      if (isCompletedMatch(m)) countByMonth[key].Completed++;
      else countByMonth[key].Upcoming++;
    }
    return Object.entries(countByMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, counts]) => ({
        month: new Date(`${month}-01`).toLocaleString("default", { month: "short", year: "2-digit" }),
        ...counts,
      }));
  }, [matches]);

  if (!selectedClubId) {
    return (
      <EmptyState
        title="No active club selected"
        description="Select a club workspace from the sidebar before managing matches."
      />
    );
  }

  if (matchesQuery.isLoading) {
    return <PageLoader label="Loading matches..." />;
  }

  if (matchesQuery.isError) {
    return (
      <EmptyState title="Could not load matches" description="Please verify matches API permissions for this club and try again." />
    );
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }} />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Matches manager</h1>
            <p className="mt-1 text-sm text-[#8aabcf]">Create, update, and track match schedule and results for the current club.</p>
          </div>
          <Button className="gap-2 bg-[var(--color-secondary)] text-white hover:bg-[#be1727]" onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={15} />
            Create match
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#9aaac4]">Total matches</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-[var(--color-tertiary)]">
            <Trophy size={18} className="text-[var(--color-primary)]" />
            {matches.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#9aaac4]">Upcoming</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-[var(--color-tertiary)]">
            <Clock3 size={18} className="text-amber-500" />
            {upcomingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#9aaac4]">Completed</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-[var(--color-tertiary)]">
            <CalendarDays size={18} className="text-emerald-600" />
            {completedCount}
          </p>
        </div>
      </section>

      {matches.length > 0 ? (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
            <p className="mb-1 text-sm font-semibold text-[var(--color-tertiary)]">Match results</p>
            <p className="mb-4 text-xs text-[#8c9bb8]">Home wins / draws / away wins</p>
            {matchResultsData.length === 0 ? (
              <div className="flex h-[160px] items-center justify-center text-xs text-[#b0bcd6]">No completed matches with scores yet</div>
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={160}>
                  <PieChart>
                    <Pie data={matchResultsData} cx="50%" cy="50%" innerRadius={40} outerRadius={68} paddingAngle={3} dataKey="value">
                      {matchResultsData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: "10px", border: "1px solid #e2e9f5", fontSize: "12px" }}
                      formatter={(value, name) => [value, name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-col gap-2">
                  {matchResultsData.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-xs text-[#64708b]">
                        {entry.name}: <span className="font-bold text-[var(--color-tertiary)]">{entry.value}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
            <p className="mb-1 text-sm font-semibold text-[var(--color-tertiary)]">Goals per match</p>
            <p className="mb-4 text-xs text-[#8c9bb8]">Last {goalsData.length} scored matches</p>
            {goalsData.length === 0 ? (
              <div className="flex h-[160px] items-center justify-center text-xs text-[#b0bcd6]">No scored matches available</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={goalsData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barSize={10}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f3fb" />
                  <XAxis dataKey="shortMatch" tick={{ fontSize: 9, fill: "#9aaac4" }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#9aaac4" }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: "10px", border: "1px solid #e2e9f5", fontSize: "12px" }}
                    cursor={{ fill: "#f0f3fb" }}
                  />
                  <Bar dataKey="Home" fill="var(--color-primary)" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Away" fill="#10b981" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
            <p className="mb-1 text-sm font-semibold text-[var(--color-tertiary)]">Activity timeline</p>
            <p className="mb-4 text-xs text-[#8c9bb8]">Matches scheduled over time</p>
            {timelineData.length === 0 ? (
              <div className="flex h-[160px] items-center justify-center text-xs text-[#b0bcd6]">No timeline data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={timelineData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorUpcoming" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f3fb" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9aaac4" }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#9aaac4" }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid #e2e9f5", fontSize: "12px" }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Area type="monotone" dataKey="Completed" stroke="var(--color-primary)" strokeWidth={2} fill="url(#colorCompleted)" dot={false} />
                  <Area type="monotone" dataKey="Upcoming" stroke="#f59e0b" strokeWidth={2} fill="url(#colorUpcoming)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-[#dce3f2] bg-white px-5 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-tertiary)]">Club matches</h2>
            <p className="text-sm text-[#64708b]">Use filters to quickly find and update match details.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a97b5]" />
              <Input
                className="w-64 pl-8"
                placeholder="Search teams, location, notes..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
            <div className="w-44">
              <Select options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
            </div>
          </div>
        </div>
      </section>

      {matches.length === 0 ? (
        <EmptyState
          title="No matches yet"
          description="Create your first match to start scheduling fixtures and recording results."
          actionLabel="Create match"
          onAction={() => setIsCreateModalOpen(true)}
        />
      ) : filteredMatches.length === 0 ? (
        <EmptyState title="No matches found" description="Try changing your search or status filter." />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredMatches.map((match) => {
            const homeTeamName = getTeamName(match.homeTeam, "Home team");
            const awayTeamName = getTeamName(match.awayTeam, "Away team");
            const hasScore = typeof match.homeScore === "number" && typeof match.awayScore === "number";
            const isCompleted = isCompletedMatch(match);
            const statusText = isCompleted ? "Completed" : "Upcoming";
            const homeWon = hasScore && match.homeScore! > match.awayScore!;
            const awayWon = hasScore && match.awayScore! > match.homeScore!;

            return (
              <article key={match.id} className="group overflow-hidden rounded-2xl border border-[#e2e9f5] bg-white shadow-sm transition-shadow hover:shadow-md">
                <div className={`h-1 w-full ${isCompleted ? "bg-emerald-500" : "bg-amber-400"}`} />
                <div className="p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 text-xs text-[#8c9bb8]">
                      <CalendarDays size={11} />
                      <span>{formatDate(match.scheduledAtUtc)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {match.isExternalOpponent ? (
                        <span className="rounded-full bg-[#f0f3fb] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6b7fa8]">External</span>
                      ) : null}
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isCompleted ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {statusText}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1 text-left">
                      <p className={`truncate text-sm font-bold ${homeWon ? "text-[var(--color-primary)]" : "text-[var(--color-tertiary)]"}`}>
                        {homeTeamName}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-[#b0bcd6]">Home</p>
                    </div>

                    <div className="flex shrink-0 flex-col items-center">
                      {hasScore ? (
                        <div className="rounded-xl bg-[var(--color-tertiary)] px-4 py-2">
                          <span className="text-lg font-bold tabular-nums tracking-tight text-white">
                            {match.homeScore} <span className="text-[#8aabcf]">—</span> {match.awayScore}
                          </span>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-[#f4f7ff] px-4 py-2">
                          <span className="text-sm font-bold text-[#b0bcd6]">vs</span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 text-right">
                      <p className={`truncate text-sm font-bold ${awayWon ? "text-emerald-600" : "text-[var(--color-tertiary)]"}`}>
                        {awayTeamName}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-[#b0bcd6]">Away</p>
                    </div>
                  </div>

                  {(match.location?.trim() || match.notes?.trim()) ? (
                    <div className="mt-4 space-y-1 border-t border-[#f0f3fb] pt-3 text-xs text-[#8c9bb8]">
                      {match.location?.trim() ? (
                        <p className="flex items-center gap-1">
                          <MapPin size={11} />
                          {match.location}
                        </p>
                      ) : null}
                      {match.notes?.trim() ? <p className="line-clamp-1 pl-0.5">{match.notes}</p> : null}
                    </div>
                  ) : null}

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#edf1fb] pt-4">
                    <Button
                      variant="outline"
                      className="gap-1"
                      onClick={() => navigate(`/matches/${match.id}`)}
                    >
                      <Eye size={13} />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-1"
                      onClick={() => {
                        setEditTarget(match);
                        editForm.reset({
                          homeTeamId: resolveTeamId(match.homeTeam, availableTeams),
                          awayTeamId: resolveTeamId(match.awayTeam, availableTeams),
                          scheduledAtLocal: toLocalInput(match.scheduledAtUtc),
                          endsAtLocal: toLocalInput(match.endsAtUtc),
                          location: match.location ?? "",
                          notes: match.notes ?? "",
                          isExternalOpponent: Boolean(match.isExternalOpponent),
                          externalOpponentName: match.externalOpponentName ?? "",
                          homeScore: typeof match.homeScore === "number" ? String(match.homeScore) : "",
                          awayScore: typeof match.awayScore === "number" ? String(match.awayScore) : "",
                        });
                      }}
                    >
                      <Pencil size={13} />
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      className="gap-1"
                      onClick={() => {
                        setDeleteTarget(match);
                        setDeleteConfirmInput("");
                      }}
                    >
                      <Trash2 size={13} />
                      Delete
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          if (createMutation.isPending) return;
          setIsCreateModalOpen(false);
        }}
        title="Create match"
        description="Schedule a new match for the active club."
      >
        <form className="space-y-3" onSubmit={createForm.handleSubmit((values) => createMutation.mutate(values))}>
          {teamsQuery.isError ? (
            <p className="rounded-lg border border-[#f4c8cc] bg-[#fff5f6] px-3 py-2 text-xs text-[var(--color-secondary)]">
              Failed to load teams. Please check permissions and try again.
            </p>
          ) : null}
          {!teamsQuery.isLoading && teamOptions.length === 0 ? (
            <p className="rounded-lg border border-[#fde7bf] bg-[#fffbf2] px-3 py-2 text-xs text-[#9a6a12]">
              No active teams found for this club. Create teams first, then schedule matches.
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Home team</label>
              <Select
                options={teamOptions}
                value={createForm.watch("homeTeamId")}
                onChange={(value) => createForm.setValue("homeTeamId", value, { shouldValidate: true })}
                placeholder={teamsQuery.isLoading ? "Loading teams..." : "Select home team"}
              />
              {createForm.formState.errors.homeTeamId ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.homeTeamId.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Away team</label>
              <Select
                options={teamOptions}
                value={createForm.watch("awayTeamId")}
                onChange={(value) => createForm.setValue("awayTeamId", value, { shouldValidate: true })}
                placeholder={teamsQuery.isLoading ? "Loading teams..." : "Select away team"}
              />
              {createForm.formState.errors.awayTeamId ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.awayTeamId.message}</p>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Scheduled at</label>
              <Input type="datetime-local" {...createForm.register("scheduledAtLocal")} />
              {createForm.formState.errors.scheduledAtLocal ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.scheduledAtLocal.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ends at</label>
              <Input type="datetime-local" {...createForm.register("endsAtLocal")} />
              {createForm.formState.errors.endsAtLocal ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.endsAtLocal.message}</p>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Location</label>
              <Input placeholder="Stadium or venue" {...createForm.register("location")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Home score</label>
                <Input type="number" min={0} {...createForm.register("homeScore")} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Away score</label>
                <Input type="number" min={0} {...createForm.register("awayScore")} />
              </div>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Notes</label>
            <Textarea placeholder="Optional details about this fixture..." {...createForm.register("notes")} />
          </div>
          <div className="space-y-2">
            <Checkbox
              checked={createForm.watch("isExternalOpponent")}
              onChange={(event) => createForm.setValue("isExternalOpponent", event.target.checked, { shouldValidate: true })}
              label="External opponent"
            />
            {createForm.watch("isExternalOpponent") ? (
              <div>
                <label className="mb-1 block text-sm font-medium">External opponent name</label>
                <Input placeholder="Opponent club name" {...createForm.register("externalOpponentName")} />
                {createForm.formState.errors.externalOpponentName ? (
                  <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.externalOpponentName.message}</p>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} disabled={createMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending} disabled={teamsQuery.isLoading || teamOptions.length === 0}>
              Create match
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => {
          if (updateMutation.isPending) return;
          setEditTarget(null);
        }}
        title="Edit match"
        description={editTarget ? `Update ${getTeamName(editTarget.homeTeam, "Home")} vs ${getTeamName(editTarget.awayTeam, "Away")}` : undefined}
      >
        <form className="space-y-3" onSubmit={editForm.handleSubmit((values) => updateMutation.mutate(values))}>
          {teamsQuery.isError ? (
            <p className="rounded-lg border border-[#f4c8cc] bg-[#fff5f6] px-3 py-2 text-xs text-[var(--color-secondary)]">
              Failed to load teams. Please check permissions and try again.
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Home team</label>
              <Select
                options={teamOptions}
                value={editForm.watch("homeTeamId")}
                onChange={(value) => editForm.setValue("homeTeamId", value, { shouldValidate: true })}
                placeholder={teamsQuery.isLoading ? "Loading teams..." : "Select home team"}
              />
              {editForm.formState.errors.homeTeamId ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{editForm.formState.errors.homeTeamId.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Away team</label>
              <Select
                options={teamOptions}
                value={editForm.watch("awayTeamId")}
                onChange={(value) => editForm.setValue("awayTeamId", value, { shouldValidate: true })}
                placeholder={teamsQuery.isLoading ? "Loading teams..." : "Select away team"}
              />
              {editForm.formState.errors.awayTeamId ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{editForm.formState.errors.awayTeamId.message}</p>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Scheduled at</label>
              <Input type="datetime-local" {...editForm.register("scheduledAtLocal")} />
              {editForm.formState.errors.scheduledAtLocal ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{editForm.formState.errors.scheduledAtLocal.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ends at</label>
              <Input type="datetime-local" {...editForm.register("endsAtLocal")} />
              {editForm.formState.errors.endsAtLocal ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{editForm.formState.errors.endsAtLocal.message}</p>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Location</label>
              <Input placeholder="Stadium or venue" {...editForm.register("location")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Home score</label>
                <Input type="number" min={0} {...editForm.register("homeScore")} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Away score</label>
                <Input type="number" min={0} {...editForm.register("awayScore")} />
              </div>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Notes</label>
            <Textarea placeholder="Optional details about this fixture..." {...editForm.register("notes")} />
          </div>
          <div className="space-y-2">
            <Checkbox
              checked={editForm.watch("isExternalOpponent")}
              onChange={(event) => editForm.setValue("isExternalOpponent", event.target.checked, { shouldValidate: true })}
              label="External opponent"
            />
            {editForm.watch("isExternalOpponent") ? (
              <div>
                <label className="mb-1 block text-sm font-medium">External opponent name</label>
                <Input placeholder="Opponent club name" {...editForm.register("externalOpponentName")} />
                {editForm.formState.errors.externalOpponentName ? (
                  <p className="mt-1 text-xs text-[var(--color-secondary)]">{editForm.formState.errors.externalOpponentName.message}</p>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)} disabled={updateMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending} disabled={teamsQuery.isLoading || teamOptions.length === 0}>
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (deleteMutation.isPending) return;
          setDeleteTarget(null);
          setDeleteConfirmInput("");
        }}
        title="Delete match"
        description={deleteTarget ? `Type "${deleteTarget.id}" to confirm deletion.` : undefined}
      >
        {deleteTarget ? (
          <div className="space-y-3">
            <p className="text-sm text-[#5e6a86]">This action cannot be undone. Match details and related statistics may be permanently removed.</p>
            <div>
              <label className="mb-1 block text-sm font-medium">Confirm match id</label>
              <Input value={deleteConfirmInput} onChange={(event) => setDeleteConfirmInput(event.target.value)} placeholder={deleteTarget.id} />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmInput("");
                }}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={deleteMutation.isPending}
                disabled={deleteConfirmInput.trim() !== deleteTarget.id}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
              >
                Delete match
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
