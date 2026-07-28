import { getWeeklyLabels, calculateMesocycleKpis } from "@/features/reports/mesocycle-chart-helpers";
import { reportTypeConfig } from "@/features/reports/report-registry";
import type { MesocycleMonthlyPlanReport } from "@/types/reports";
import type { PdfExportModel } from "./export-types";

export const buildReportExportModel = (
  report: MesocycleMonthlyPlanReport,
  logoSrc: string,
  createdByName: string,
  updatedByName: string,
): PdfExportModel => ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt: new Date().toISOString(),
  activeWeeks: getWeeklyLabels(report.payload),
  kpis: calculateMesocycleKpis(report.payload),
  reportTypeLabel: reportTypeConfig[report.reportType]?.displayTitle ?? report.reportType,
  formattedMonth: formatMonth(report.payload.metadata.month),
});

export const formatMonth = (month: string): string => {
  if (!month) return "—";
  try {
    const [year, value] = month.split("-");
    if (!year || !value) return month;
    const date = new Date(Number(year), Number(value) - 1, 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  } catch {
    return month;
  }
};

export const formatDateShort = (value: string): string => {
  try {
    return new Date(value).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
};

export const formatDateTime = (value: string): string => {
  try {
    return new Date(value).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

export const valueOrDash = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};
