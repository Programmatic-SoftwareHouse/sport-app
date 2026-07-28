import { PDF_BRAND } from "../branding";
import { PdfInnerPage, PdfSectionHeading } from "./PdfInnerPage";
import { PdfWeeklyLoadChart } from "../charts/PdfWeeklyLoadChart";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;

type MetricChipProps = {
  label: string;
  value: string;
  unit?: string;
  accent: string;
};

const MetricChip = ({ label, value, unit, accent }: MetricChipProps) => (
  <div
    style={{
      flex: 1,
      background: B.colors.white,
      border: `1px solid ${B.colors.border}`,
      borderRadius: 12,
      padding: "16px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 6,
      boxShadow: "0 2px 6px rgba(0,34,68,0.04)",
    }}
  >
    <div
      style={{
        width: 28,
        height: 3,
        borderRadius: 2,
        background: accent,
        marginBottom: 2,
      }}
    />
    <div
      style={{
        fontSize: 9,
        fontWeight: 700,
        color: B.colors.text.light,
        textTransform: "uppercase",
        letterSpacing: "0.16em",
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: 26,
        fontWeight: 800,
        color: B.colors.text.dark,
        lineHeight: 1,
      }}
    >
      {value}
    </div>
    {unit ? (
      <div style={{ fontSize: 10, color: B.colors.text.light }}>{unit}</div>
    ) : null}
  </div>
);

type Props = { model: PdfExportModel; pageNumber: number };

export const PdfTrainingLoadPage = ({ model, pageNumber }: Props) => {
  const { kpis } = model;

  const metrics: MetricChipProps[] = [
    {
      label: "Avg Volume / Week",
      value:
        kpis.avgTotalVolume !== null ? String(kpis.avgTotalVolume) : "—",
      unit: "minutes",
      accent: B.colors.primary,
    },
    {
      label: "Avg High Intensity",
      value:
        kpis.avgHighIntensity !== null ? `${kpis.avgHighIntensity}%` : "—",
      unit: "of total training",
      accent: B.colors.secondary,
    },
    {
      label: "Aerobic Sessions",
      value:
        kpis.totalAerobicSessions !== null
          ? String(kpis.totalAerobicSessions)
          : "—",
      unit: "across mesocycle",
      accent: "#1d7ad4",
    },
    {
      label: "Strength Sessions",
      value:
        kpis.totalStrengthSessions !== null
          ? String(kpis.totalStrengthSessions)
          : "—",
      unit: "across mesocycle",
      accent: "#7c3aed",
    },
    {
      label: "Recovery Sessions",
      value:
        kpis.totalRecoverySessions !== null
          ? String(kpis.totalRecoverySessions)
          : "—",
      unit: "across mesocycle",
      accent: "#059669",
    },
  ];

  return (
    <PdfInnerPage
      pageId="training-load"
      model={model}
      pageLabel="Training Load"
      pageNumber={pageNumber}
      accentColor={B.colors.primary}
    >
      <PdfSectionHeading
        overline="Section 1"
        title="Training Load Overview"
        description="Weekly training volume (minutes) and high-intensity percentage across the mesocycle."
        accentColor={B.colors.primary}
      />

      {/* Chart */}
      <div
        style={{
          background: B.colors.surface,
          border: `1px solid ${B.colors.border}`,
          borderRadius: 16,
          padding: "20px 16px 12px",
          marginBottom: 28,
        }}
      >
        <PdfWeeklyLoadChart payload={model.report.payload} />
      </div>

      {/* Metric chips */}
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: B.colors.text.light,
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          marginBottom: 12,
        }}
      >
        Cycle Summary
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        {metrics.map((m) => (
          <MetricChip key={m.label} {...m} />
        ))}
      </div>
    </PdfInnerPage>
  );
};
