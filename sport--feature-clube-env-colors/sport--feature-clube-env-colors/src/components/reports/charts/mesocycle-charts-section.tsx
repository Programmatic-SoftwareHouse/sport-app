import { useMemo } from "react";
import { ChartErrorBoundary } from "@/components/reports/charts/empty-chart-state";
import { ReportSummaryCards } from "@/components/reports/charts/report-summary-cards";
import { WeeklyLoadChart } from "@/components/reports/charts/weekly-load-chart";
import { PhysicalWorkloadChart } from "@/components/reports/charts/physical-workload-chart";
import { TechnicalTacticalCharts } from "@/components/reports/charts/technical-tactical-charts";
import { WellnessTrendChart } from "@/components/reports/charts/wellness-trend-chart";
import { TestingTimelineSummary } from "@/components/reports/charts/testing-timeline-summary";
import type { MesocycleMonthlyPlanReport } from "@/types/reports";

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
    <ChartErrorBoundary>
      {children}
    </ChartErrorBoundary>
  </section>
);

type MesocycleChartsSectionProps = {
  report: MesocycleMonthlyPlanReport;
};

export const MesocycleChartsSection = ({ report }: MesocycleChartsSectionProps) => {
  const { payload } = report;

  // Memoize to avoid re-creating the payload reference across renders
  const stablePayload = useMemo(() => payload, [payload]);

  return (
    <div className="space-y-5">
      {/* Summary + KPI cards */}
      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[var(--color-tertiary)]">Overview</h3>
          <p className="mt-0.5 text-sm text-[#7d8ba9]">Report metadata and performance summary.</p>
        </div>
        <ChartErrorBoundary>
          <ReportSummaryCards report={report} />
        </ChartErrorBoundary>
      </section>

      {/* Weekly training load */}
      <ChartSection
        title="Weekly Training Load"
        description="Total volume and high intensity percentage across the mesocycle."
      >
        <WeeklyLoadChart payload={stablePayload} />
      </ChartSection>

      {/* Physical workload */}
      <ChartSection
        title="Physical Workload"
        description="Session counts by training category per week."
      >
        <PhysicalWorkloadChart payload={stablePayload} />
      </ChartSection>

      {/* Technical & tactical */}
      <ChartSection
        title="Technical & Tactical Emphasis"
        description="Weekly distribution of technical and tactical training activities."
      >
        <TechnicalTacticalCharts payload={stablePayload} />
      </ChartSection>

      {/* Wellness & recovery */}
      <ChartSection
        title="Wellness & Recovery"
        description="Load–recovery balance: RPE targets and ice bath sessions."
      >
        <WellnessTrendChart payload={stablePayload} />
      </ChartSection>

      {/* Testing & data */}
      <ChartSection
        title="Testing & Data"
        description="Status of assessment and monitoring activities by week."
      >
        <TestingTimelineSummary payload={stablePayload} />
      </ChartSection>
    </div>
  );
};
