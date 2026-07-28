import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartErrorBoundary, EmptyChartState } from "@/components/reports/charts/empty-chart-state";
import {
  getMacrocyclePhaseDistribution,
  getMacrocycleWeeklyPhaseMix,
  getOrderedMacrocycleWeeks,
  MACROCYCLE_PHASE_COLORS,
  MACROCYCLE_PHASE_LABELS,
  MACROCYCLE_PHASE_ORDER,
} from "@/features/reports/macrocycle-chart-helpers";
import type { MacrocyclePeriodizationReport } from "@/types/reports";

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

// ─── Shared section wrapper ────────────────────────────────────────────────
type ChartSectionProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

const ChartSection = ({ title, description, children }: ChartSectionProps) => (
  <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
    <div className="mb-4">
      <h3 className="text-base font-semibold text-[var(--color-tertiary)]">{title}</h3>
      {description ? <p className="mt-0.5 text-sm text-[#7d8ba9]">{description}</p> : null}
    </div>
    <ChartErrorBoundary>{children}</ChartErrorBoundary>
  </section>
);

// ─── Metric KPI card (matches mesocycle KpiCard) ──────────────────────────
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
      <p className="text-2xl font-bold" style={{ color }}>
        {value}
      </p>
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

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
};

// ─── Main component ────────────────────────────────────────────────────────
type Props = { report: MacrocyclePeriodizationReport };

export const MacrocycleChartsSection = ({ report }: Props) => {
  const { payload } = report;

  const phaseDistribution = useMemo(() => getMacrocyclePhaseDistribution(payload), [payload]);
  const weeklyPhaseMix = useMemo(() => getMacrocycleWeeklyPhaseMix(payload), [payload]);
  const orderedWeeks = useMemo(() => getOrderedMacrocycleWeeks(payload.weeks), [payload.weeks]);

  const hasAnyData = phaseDistribution.some((d) => d.count > 0);

  const metadataItems = [
    { label: "Period", value: formatMonth(payload.metadata.month) },
    { label: "Cycle", value: payload.metadata.cycleLabel || "—" },
    { label: "Coach", value: payload.metadata.coach || "—" },
    { label: "Group", value: payload.metadata.groupName || report.targetName || "—" },
    { label: "Target type", value: report.targetType },
    { label: "Last updated", value: formatDate(report.updatedAt) },
  ];

  const kpiItems = [
    { label: "Total Players", value: String(payload.keyMetrics.totalPlayers), unit: "players", color: "#4f7cff" },
    { label: "Groups", value: String(payload.keyMetrics.groups), unit: "training groups", color: "#1d7ad4" },
    { label: "Sessions / Wk", value: String(payload.keyMetrics.sessionsPerWeekAvg), unit: "avg", color: "#7c3aed" },
    { label: "Weeks / Cycle", value: String(payload.keyMetrics.weeksPerCycle), unit: "total weeks", color: "#059669" },
  ];

  // Build phase timeline from first (group) row
  const groupRow = payload.rows[0];
  const phaseTimeline = orderedWeeks.map((week) => ({
    week,
    weekLabel: payload.weeks[week],
    phase: groupRow?.values[week] ?? "ASS",
  }));

  return (
    <div className="space-y-5">
      {/* ── Overview ───────────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[var(--color-tertiary)]">Overview</h3>
          <p className="mt-0.5 text-sm text-[#7d8ba9]">Macrocycle metadata and periodization summary.</p>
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
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#9aaac4]">Key metrics</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {kpiItems.map((item) => (
                  <KpiCard key={item.label} {...item} />
                ))}
              </div>
            </div>
          </div>
        </ChartErrorBoundary>
      </section>

      {/* ── Phase Timeline (group row) ──────────────────────────────── */}
      <ChartSection
        title="Phase Timeline"
        description="The planned phase sequence across all weeks for the primary group row."
      >
        <div className="flex flex-wrap gap-1.5">
          {phaseTimeline.map(({ week, weekLabel, phase }, i) => (
            <div key={week} className="flex flex-col items-center gap-1">
              <span className="text-[10px] text-[#9aaac4]">{weekLabel}</span>
              <div
                className="flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-[11px] font-bold text-white"
                style={{ backgroundColor: MACROCYCLE_PHASE_COLORS[phase] }}
                title={`${weekLabel}: ${MACROCYCLE_PHASE_LABELS[phase]}`}
              >
                {phase}
              </div>
              {i < phaseTimeline.length - 1 ? (
                <span className="text-[9px] text-[#c8d4e8]" />
              ) : null}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {MACROCYCLE_PHASE_ORDER.map((phase) => (
            <div key={phase} className="flex items-center gap-1.5">
              <div
                className="h-3 w-3 rounded-sm"
                style={{ backgroundColor: MACROCYCLE_PHASE_COLORS[phase] }}
              />
              <span className="text-xs text-[#6d7f9b]">
                {phase} — {MACROCYCLE_PHASE_LABELS[phase]}
              </span>
            </div>
          ))}
        </div>
      </ChartSection>

      {/* ── Phase Distribution chart ────────────────────────────────── */}
      <ChartSection
        title="Phase Distribution"
        description="Total number of assigned cells by phase across all rows and weeks."
      >
        {!hasAnyData ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={phaseDistribution}
              margin={{ top: 4, right: 16, bottom: 0, left: -8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
              <XAxis dataKey="phase" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={36} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE.contentStyle}
                cursor={TOOLTIP_STYLE.cursor}
                formatter={(value: number, _name: string, props: { payload?: { label?: string } }) => [
                  value,
                  props.payload?.label ?? "",
                ]}
              />
              <Bar dataKey="count" name="Assignments" radius={[6, 6, 0, 0]} barSize={36}>
                {phaseDistribution.map((entry) => (
                  <Cell key={entry.phase} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>

      {/* ── Weekly Phase Mix chart ─────────────────────────────────── */}
      <ChartSection
        title="Weekly Phase Mix"
        description="How phases are distributed each week across the selected group and members."
      >
        {!hasAnyData ? (
          <EmptyChartState />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={weeklyPhaseMix}
              margin={{ top: 4, right: 16, bottom: 0, left: -8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
              <XAxis dataKey="weekLabel" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={36} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE.contentStyle}
                cursor={TOOLTIP_STYLE.cursor}
              />
              <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
              {MACROCYCLE_PHASE_ORDER.map((phase) => (
                <Bar
                  key={phase}
                  dataKey={phase}
                  stackId="phase"
                  name={MACROCYCLE_PHASE_LABELS[phase]}
                  fill={MACROCYCLE_PHASE_COLORS[phase]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartSection>
    </div>
  );
};
