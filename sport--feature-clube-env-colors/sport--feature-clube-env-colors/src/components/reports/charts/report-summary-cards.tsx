import { useMemo } from "react";
import { calculateMesocycleKpis } from "@/features/reports/mesocycle-chart-helpers";
import type { MesocycleMonthlyPlanReport } from "@/types/reports";

type SummaryCardProps = {
  label: string;
  value: string;
};

const SummaryCard = ({ label, value }: SummaryCardProps) => (
  <div className="rounded-xl border border-[#edf1fb] bg-[#f8faff] px-3 py-3">
    <p className="text-xs font-medium uppercase tracking-wide text-[#8da0c3]">{label}</p>
    <p className="mt-0.5 text-sm font-semibold text-[var(--color-tertiary)]">{value}</p>
  </div>
);

type KpiCardProps = {
  label: string;
  value: string;
  unit?: string;
  color?: string;
};

const KpiCard = ({ label, value, unit, color = "#4f7cff" }: KpiCardProps) => (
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

const formatMonth = (month: string) => {
  if (!month) return "—";
  try {
    const [year, m] = month.split("-");
    if (!year || !m) return month;
    const date = new Date(Number(year), Number(m) - 1, 1);
    return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  } catch {
    return month;
  }
};

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

type ReportSummaryCardsProps = {
  report: MesocycleMonthlyPlanReport;
};

export const ReportSummaryCards = ({ report }: ReportSummaryCardsProps) => {
  const { payload } = report;
  const kpis = useMemo(() => calculateMesocycleKpis(payload), [payload]);

  const metadataItems: Array<{ label: string; value: string }> = [
    { label: "Month", value: formatMonth(payload.metadata.month) },
    { label: "Phase", value: payload.metadata.phase || "—" },
    { label: "Coach", value: payload.metadata.coach || "—" },
    { label: "Target", value: report.targetName || "—" },
    { label: "Target type", value: report.targetType },
    { label: "Last updated", value: formatDate(report.updatedAt) },
  ];

  const kpiItems: Array<KpiCardProps> = [
    {
      label: "Avg. total volume",
      value: kpis.avgTotalVolume !== null ? String(kpis.avgTotalVolume) : "—",
      unit: "min / week",
      color: "#4f7cff",
    },
    {
      label: "Avg. high intensity",
      value: kpis.avgHighIntensity !== null ? `${kpis.avgHighIntensity}%` : "—",
      color: "#f59e0b",
    },
    {
      label: "Total aerobic sessions",
      value: kpis.totalAerobicSessions !== null ? String(kpis.totalAerobicSessions) : "—",
      color: "#4f7cff",
    },
    {
      label: "Total strength sessions",
      value: kpis.totalStrengthSessions !== null ? String(kpis.totalStrengthSessions) : "—",
      color: "#818cf8",
    },
    {
      label: "Total recovery sessions",
      value: kpis.totalRecoverySessions !== null ? String(kpis.totalRecoverySessions) : "—",
      color: "#10b981",
    },
  ];

  return (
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {kpiItems.map((item) => (
            <KpiCard key={item.label} {...item} />
          ))}
        </div>
      </div>
    </div>
  );
};
