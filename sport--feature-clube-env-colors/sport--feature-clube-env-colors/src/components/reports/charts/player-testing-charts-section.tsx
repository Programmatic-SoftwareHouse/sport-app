import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartErrorBoundary, EmptyChartState } from "@/components/reports/charts/empty-chart-state";
import type { PlayerTestingPerformanceReport } from "@/types/reports";

const TOOLTIP_STYLE = {
  contentStyle: {
    borderRadius: "10px",
    border: "1px solid #e2e9f5",
    fontSize: "12px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
  },
  cursor: { fill: "rgba(79,124,255,0.04)" },
};
const AXIS_TICK = { fontSize: 10, fill: "#8898b8" };

// 10 distinct player colors for charts
const PLAYER_COLORS = [
  "#4f7cff", "#f59e0b", "#10b981", "#e11d48", "#7c3aed",
  "#0ea5e9", "#d97706", "#059669", "#ec4899", "#6366f1",
];

// ─── Section wrapper (matches mesocycle style) ────────────────────────────

const ChartSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
    <div className="mb-4">
      <h3 className="text-base font-semibold text-[var(--color-tertiary)]">{title}</h3>
      {description ? <p className="mt-0.5 text-sm text-[#7d8ba9]">{description}</p> : null}
    </div>
    <ChartErrorBoundary>{children}</ChartErrorBoundary>
  </section>
);

const KpiCard = ({
  label,
  value,
  unit,
  color = "#4f7cff",
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
}) => (
  <div className="rounded-xl border border-[#edf1fb] bg-white p-4">
    <p className="text-xs font-medium uppercase tracking-wide text-[#8da0c3]">{label}</p>
    <div className="mt-1 flex items-baseline gap-1">
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
      {unit ? <span className="text-xs text-[#8da0c3]">{unit}</span> : null}
    </div>
  </div>
);

const SummaryCard = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border border-[#edf1fb] bg-[#f8faff] px-3 py-3">
    <p className="text-xs font-medium uppercase tracking-wide text-[#8da0c3]">{label}</p>
    <p className="mt-0.5 text-sm font-semibold text-[var(--color-tertiary)]">{value}</p>
  </div>
);

const formatMonth = (month: string) => {
  if (!month) return "—";
  try {
    const [year, m] = month.split("-");
    if (!year || !m) return month;
    return new Date(Number(year), Number(m) - 1, 1).toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    });
  } catch {
    return month;
  }
};

const avg = (values: (number | null)[]) => {
  const nums = values.filter((v): v is number => v !== null);
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
};

const fmt = (v: number | null) => (v !== null ? String(v) : "—");

// ─── Main component ───────────────────────────────────────────────────────

export const PlayerTestingChartsSection = ({
  report,
}: {
  report: PlayerTestingPerformanceReport;
}) => {
  const { payload } = report;
  const rows = payload.rows;

  const avgTechnical = useMemo(() => avg(rows.map((r) => r.values.scoreTechnical)), [rows]);
  const avgPhysical = useMemo(() => avg(rows.map((r) => r.values.scorePhysical)), [rows]);
  const avgOverall = useMemo(() => avg(rows.map((r) => r.values.scoreOverall)), [rows]);

  // ── Scores chart data ─────────────────────────────────────────────
  const scoresData = useMemo(
    () =>
      rows.map((row) => ({
        name: row.playerName.split(" ")[0] ?? row.playerName,
        Technical: row.values.scoreTechnical,
        Physical: row.values.scorePhysical,
        Overall: row.values.scoreOverall,
      })),
    [rows],
  );
  const hasScores = scoresData.some(
    (d) => d.Technical !== null || d.Physical !== null || d.Overall !== null,
  );

  // ── Radar chart (per-player scores breakdown) ─────────────────────
  const radarData = useMemo(
    () => [
      { metric: "Technical", value: avgTechnical, fullMark: 10 },
      { metric: "Physical", value: avgPhysical, fullMark: 10 },
      { metric: "Overall", value: avgOverall, fullMark: 10 },
      {
        metric: "Aerobic",
        value:
          avg(rows.map((r) => r.values.aerobic30_15)) !== null
            ? Math.min(10, Math.round(((avg(rows.map((r) => r.values.aerobic30_15)) ?? 0) / 25) * 10 * 10) / 10)
            : null,
        fullMark: 10,
      },
      {
        metric: "Jump CMJ",
        value:
          avg(rows.map((r) => r.values.jumpCmj)) !== null
            ? Math.min(10, Math.round(((avg(rows.map((r) => r.values.jumpCmj)) ?? 0) / 60) * 10 * 10) / 10)
            : null,
        fullMark: 10,
      },
      {
        metric: "Peak Speed",
        value:
          avg(rows.map((r) => r.values.peakSpeedKmh)) !== null
            ? Math.min(10, Math.round(((avg(rows.map((r) => r.values.peakSpeedKmh)) ?? 0) / 35) * 10 * 10) / 10)
            : null,
        fullMark: 10,
      },
    ],
    [avgTechnical, avgPhysical, avgOverall, rows],
  );
  const hasRadar = radarData.some((d) => d.value !== null);

  // ── Speed chart data ──────────────────────────────────────────────
  const speedData = useMemo(
    () =>
      rows.map((row) => ({
        name: row.playerName.split(" ")[0] ?? row.playerName,
        "5m Sprint": row.values.itSpeed5m,
        "30m Sprint": row.values.itSpeed30m,
        "Sprint Best": row.values.repeatedSprintBest,
      })),
    [rows],
  );
  const hasSpeed = speedData.some(
    (d) => d["5m Sprint"] !== null || d["30m Sprint"] !== null || d["Sprint Best"] !== null,
  );

  // ── Jump data ─────────────────────────────────────────────────────
  const jumpData = useMemo(
    () =>
      rows.map((row) => ({
        name: row.playerName.split(" ")[0] ?? row.playerName,
        CMJ: row.values.jumpCmj,
        SSI: row.values.jumpSsi,
      })),
    [rows],
  );
  const hasJump = jumpData.some((d) => d.CMJ !== null || d.SSI !== null);

  // ── GPS data ──────────────────────────────────────────────────────
  const gpsData = useMemo(
    () =>
      rows.map((row) => ({
        name: row.playerName.split(" ")[0] ?? row.playerName,
        "Total Dist (km)": row.values.gpsTotalDistanceKm,
        "Peak Speed (km/h)": row.values.peakSpeedKmh,
        "HSR (m)": row.values.hsrDistanceM !== null ? row.values.hsrDistanceM / 100 : null,
      })),
    [rows],
  );
  const hasGps = gpsData.some(
    (d) => d["Total Dist (km)"] !== null || d["Peak Speed (km/h)"] !== null || d["HSR (m)"] !== null,
  );

  const metadataItems = [
    { label: "Period", value: formatMonth(payload.metadata.month) },
    { label: "Season", value: payload.metadata.season || "—" },
    { label: "Coach", value: payload.metadata.coach || "—" },
    { label: "Group", value: payload.metadata.groupName || report.targetName || "—" },
    { label: "Players", value: String(rows.length) },
    { label: "Last updated", value: new Date(report.updatedAt).toLocaleDateString() },
  ];

  return (
    <div className="space-y-5">
      {/* ── Overview ─────────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[var(--color-tertiary)]">Overview</h3>
          <p className="mt-0.5 text-sm text-[#7d8ba9]">Report summary and average performance scores.</p>
        </div>
        <ChartErrorBoundary>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#9aaac4]">Report details</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {metadataItems.map((item) => (
                  <SummaryCard key={item.label} label={item.label} value={item.value} />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#9aaac4]">Group averages</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <KpiCard label="Avg. Technical" value={fmt(avgTechnical)} unit="/ 10" color="#4f7cff" />
                <KpiCard label="Avg. Physical" value={fmt(avgPhysical)} unit="/ 10" color="#7c3aed" />
                <KpiCard label="Avg. Overall" value={fmt(avgOverall)} unit="/ 10" color="#10b981" />
              </div>
            </div>
          </div>
        </ChartErrorBoundary>
      </section>

      {/* ── Team Profile Radar ────────────────────────────────────────── */}
      <ChartSection
        title="Team Performance Profile"
        description="Normalised average scores across key physical and technical dimensions (out of 10)."
      >
        {!hasRadar ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
              <PolarGrid stroke="#e2e9f5" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: "#7d8ba9" }} />
              <Radar
                name="Group Avg"
                dataKey="value"
                stroke="#4f7cff"
                fill="#4f7cff"
                fillOpacity={0.22}
                strokeWidth={2}
                dot={{ r: 4, fill: "#4f7cff" }}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>

      {/* ── Player Scores ────────────────────────────────────────────── */}
      <ChartSection
        title="Player Scores Comparison"
        description="Technical, physical and overall scores per player."
      >
        {!hasScores ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={scoresData} margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} domain={[0, 10]} />
              <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
              <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
              <Bar dataKey="Technical" fill="#4f7cff" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar dataKey="Physical" fill="#7c3aed" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar dataKey="Overall" fill="#10b981" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>

      {/* ── Speed ────────────────────────────────────────────────────── */}
      <ChartSection
        title="Speed Performance"
        description="Sprint times (lower is better): 5m and 30m IT speed, repeated sprint best."
      >
        {!hasSpeed ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={speedData} margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
              <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
              <Bar dataKey="5m Sprint" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar dataKey="30m Sprint" fill="#ea580c" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar dataKey="Sprint Best" fill="#e11d48" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>

      {/* ── Jump Power ───────────────────────────────────────────────── */}
      <ChartSection
        title="Jump / Power"
        description="CMJ and SSI jump height (cm) — higher is better."
      >
        {!hasJump ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={jumpData} margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
              <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
              <Bar dataKey="CMJ" fill="#0ea5e9" radius={[4, 4, 0, 0]} barSize={20} isAnimationActive={false} />
              <Bar dataKey="SSI" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>

      {/* ── GPS ──────────────────────────────────────────────────────── */}
      <ChartSection
        title="GPS Performance"
        description="Total distance (km), peak speed (km/h) and HSR distance (×100m) per player."
      >
        {!hasGps ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={gpsData} margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
              <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
              <Bar dataKey="Total Dist (km)" fill="#10b981" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar dataKey="Peak Speed (km/h)" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
              <Bar dataKey="HSR (m)" fill="#4f7cff" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>
    </div>
  );
};

// Keep export for potential future use
export { PLAYER_COLORS };
