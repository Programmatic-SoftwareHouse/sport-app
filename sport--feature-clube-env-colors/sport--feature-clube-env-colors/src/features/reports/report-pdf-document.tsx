import type { ReactNode } from "react";
import { ReportSummaryCards } from "@/components/reports/charts/report-summary-cards";
import { PhysicalWorkloadChart } from "@/components/reports/charts/physical-workload-chart";
import { TechnicalTacticalCharts } from "@/components/reports/charts/technical-tactical-charts";
import { TestingTimelineSummary } from "@/components/reports/charts/testing-timeline-summary";
import { WellnessTrendChart } from "@/components/reports/charts/wellness-trend-chart";
import { WeeklyLoadChart } from "@/components/reports/charts/weekly-load-chart";
import { reportTypeConfig } from "@/features/reports/report-registry";
import { resolveReportAuditUserName } from "@/features/reports/report-audit";
import type { MesocycleMonthlyPlanReport, MesocycleRow, WeekKey } from "@/types/reports";

type ReportPdfDocumentProps = {
  report: MesocycleMonthlyPlanReport;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
  logoSrc: string;
};

const weekKeys: WeekKey[] = ["week1", "week2", "week3", "week4", "week5"];

const formatMonth = (month: string) => {
  if (!month) return "—";
  try {
    const [year, value] = month.split("-");
    if (!year || !value) return month;
    const date = new Date(Number(year), Number(value) - 1, 1);
    return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  } catch {
    return month;
  }
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

type StructuredSectionKey = "physical" | "technical" | "tactical" | "testingData" | "wellness";

const getSectionRows = (key: StructuredSectionKey, title: string, rows: MesocycleRow[], weekLabels: Record<WeekKey, string>) => (
  <section
    key={key}
    data-pdf-block={`detail-${key}`}
    className="rounded-[24px] border border-[#dde6f2] bg-white p-5 shadow-[0_10px_30px_rgba(11,25,54,0.04)]"
  >
    <h3 className="text-[15px] font-semibold text-[var(--color-tertiary)]">{title}</h3>
    <div className="mt-3 overflow-hidden rounded-2xl border border-[#e8eef8]">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-[#f6f9ff]">
            <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[#7387a8]">Metric</th>
            <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[#7387a8]">Note</th>
            {weekKeys.map((week) => (
              <th key={week} className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[#7387a8]">
                {weekLabels[week]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-[#edf1fb]">
              <td className="px-3 py-3 text-sm font-medium text-[var(--color-tertiary)]">{row.label}</td>
              <td className="px-3 py-3 text-xs text-[#66799b]">{row.metricNote}</td>
              {weekKeys.map((week) => (
                <td key={`${row.key}-${week}`} className="px-3 py-3 text-sm text-[#425372]">
                  {typeof row.values[week] === "boolean" ? (row.values[week] ? "Yes" : "No") : row.values[week] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const reportSections: Array<{ key: StructuredSectionKey; label: string }> = [
  { key: "physical", label: "Physical" },
  { key: "technical", label: "Technical" },
  { key: "tactical", label: "Tactical" },
  { key: "testingData", label: "Testing & Data" },
  { key: "wellness", label: "Wellness" },
];

const ChartCard = ({
  title,
  description,
  children,
  blockKey,
}: {
  title: string;
  description: string;
  children: ReactNode;
  blockKey: string;
}) => (
  <section data-pdf-block={blockKey} className="rounded-[24px] border border-[#dde6f2] bg-white p-5 shadow-[0_10px_30px_rgba(11,25,54,0.04)]">
    <div className="mb-4">
      <h3 className="text-[15px] font-semibold text-[var(--color-tertiary)]">{title}</h3>
      <p className="mt-1 text-sm text-[#66799b]">{description}</p>
    </div>
    {children}
  </section>
);

export const ReportPdfDocument = ({ report, createdByName, updatedByName, generatedAt, logoSrc }: ReportPdfDocumentProps) => {
  const reportTypeLabel = reportTypeConfig[report.reportType]?.displayTitle ?? report.reportType;
  const targetTypeLabel = report.targetType.charAt(0).toUpperCase() + report.targetType.slice(1);
  const auditLookup = new Map<string, string>();
  auditLookup.set(report.createdBy.id, createdByName);
  auditLookup.set(report.updatedBy.id, updatedByName);

  return (
    <div className="bg-white px-8 py-8 text-[#0a0a0a]">
      <header
        data-pdf-block="header"
        className="overflow-hidden rounded-[28px] bg-[var(--color-tertiary)] px-7 py-7 text-white shadow-[0_20px_50px_rgba(2,9,28,0.22)]"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-4">
              <img src={logoSrc} alt="Brand logo" className="h-12 w-auto object-contain" crossOrigin="anonymous" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: "rgba(255,255,255,0.6)" }}>
                  Report export
                </p>
                <h1 className="mt-1 text-3xl font-bold leading-tight">{report.title}</h1>
              </div>
            </div>
            <p className="mt-4 max-w-xl text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
              {reportTypeLabel} for {report.targetName} in {formatMonth(report.payload.metadata.month)}
            </p>
          </div>
          <div
            className="rounded-2xl px-4 py-3 text-right"
            style={{ border: "1px solid rgba(255,255,255,0.15)", backgroundColor: "rgba(255,255,255,0.08)" }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: "rgba(255,255,255,0.55)" }}>
              Generated
            </p>
            <p className="mt-1 text-sm font-medium">{formatDateTime(generatedAt)}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Target", value: report.targetName },
            { label: "Type", value: targetTypeLabel },
            { label: "Created by", value: resolveReportAuditUserName(report.createdBy, auditLookup) },
            { label: "Updated by", value: resolveReportAuditUserName(report.updatedBy, auditLookup) },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl px-4 py-3"
              style={{ border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.08)" }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: "rgba(255,255,255,0.55)" }}>
                {item.label}
              </p>
              <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </header>

      <main className="space-y-6 pt-6">
        <section data-pdf-block="summary" className="rounded-[24px] border border-[#dde6f2] bg-[#f8fbff] p-5 shadow-[0_10px_30px_rgba(11,25,54,0.03)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8a9ab7]">Summary</p>
              <h2 className="mt-1 text-lg font-bold text-[var(--color-tertiary)]">Key metadata and performance summary</h2>
            </div>
            <div className="rounded-2xl bg-white px-4 py-2 text-right shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8a9ab7]">Period</p>
              <p className="mt-1 text-sm font-semibold text-[var(--color-tertiary)]">{formatMonth(report.payload.metadata.month)}</p>
            </div>
          </div>
          <ReportSummaryCards report={report} />
          {report.payload.metadata.notes ? (
            <div className="mt-4 rounded-2xl border border-[#e3eaf6] bg-white px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8a9ab7]">Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#4b5d80]">{report.payload.metadata.notes}</p>
            </div>
          ) : null}
        </section>

        <section className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8a9ab7]">Charts</p>
            <h2 className="mt-1 text-lg font-bold text-[var(--color-tertiary)]">Visual performance overview</h2>
          </div>

          <div className="grid gap-4">
            <ChartCard blockKey="chart-weekly-load" title="Weekly Training Load" description="Total volume and high intensity percentage across the mesocycle.">
              <WeeklyLoadChart payload={report.payload} />
            </ChartCard>
            <ChartCard blockKey="chart-physical-workload" title="Physical Workload" description="Session counts by training category per week.">
              <PhysicalWorkloadChart payload={report.payload} />
            </ChartCard>
            <ChartCard blockKey="chart-technical-tactical" title="Technical & Tactical Emphasis" description="Weekly distribution of technical and tactical training activities.">
              <TechnicalTacticalCharts payload={report.payload} />
            </ChartCard>
            <ChartCard blockKey="chart-wellness" title="Wellness & Recovery" description="Load and recovery balance across the cycle.">
              <WellnessTrendChart payload={report.payload} />
            </ChartCard>
            <ChartCard blockKey="chart-testing" title="Testing & Data" description="Assessment and monitoring activity by week.">
              <TestingTimelineSummary payload={report.payload} />
            </ChartCard>
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8a9ab7]">Detailed report</p>
            <h2 className="mt-1 text-lg font-bold text-[var(--color-tertiary)]">Structured report content</h2>
          </div>

          <div className="grid gap-4">
            {reportSections.map((section) => getSectionRows(section.key, section.label, report.payload.sections[section.key], report.payload.weeks))}
          </div>

          <section data-pdf-block="coach-notes" className="rounded-[24px] border border-[#dde6f2] bg-white p-5 shadow-[0_10px_30px_rgba(11,25,54,0.04)]">
            <h3 className="text-[15px] font-semibold text-[var(--color-tertiary)]">Coach Notes</h3>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#4b5d80]">
              {report.payload.sections.coachNotes || "—"}
            </p>
          </section>
        </section>
      </main>
    </div>
  );
};

