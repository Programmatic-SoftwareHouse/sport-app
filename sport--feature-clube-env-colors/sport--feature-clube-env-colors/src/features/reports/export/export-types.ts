import type { MesocycleMonthlyPlanReport } from "@/types/reports";
import type { WeeklyLabel, MesocycleKpis } from "@/features/reports/mesocycle-chart-helpers";

export type PdfExportModel = {
  report: MesocycleMonthlyPlanReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
  activeWeeks: WeeklyLabel[];
  kpis: MesocycleKpis;
  reportTypeLabel: string;
  formattedMonth: string;
};
