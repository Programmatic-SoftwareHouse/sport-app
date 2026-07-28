import { PDF_BRAND } from "../branding";
import { PdfInnerPage, PdfSectionHeading } from "./PdfInnerPage";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;

type KpiBlockProps = {
  label: string;
  value: string;
  unit?: string;
  accent: string;
};

const KpiBlock = ({ label, value, unit, accent }: KpiBlockProps) => (
  <div
    style={{
      flex: 1,
      background: B.colors.white,
      border: `1px solid ${B.colors.border}`,
      borderRadius: 14,
      padding: "20px 16px",
      borderTop: `4px solid ${accent}`,
      boxShadow: "0 2px 8px rgba(0,34,68,0.04)",
    }}
  >
    <div
      style={{
        fontSize: 9,
        fontWeight: 700,
        color: B.colors.text.light,
        textTransform: "uppercase",
        letterSpacing: "0.18em",
        marginBottom: 10,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: 30,
        fontWeight: 800,
        color: accent,
        lineHeight: 1,
        marginBottom: unit ? 6 : 0,
      }}
    >
      {value}
    </div>
    {unit ? (
      <div style={{ fontSize: 10, color: B.colors.text.light, marginTop: 4 }}>
        {unit}
      </div>
    ) : null}
  </div>
);

type MetaCardProps = {
  label: string;
  value: string;
};

const MetaCard = ({ label, value }: MetaCardProps) => (
  <div
    style={{
      background: B.colors.surface,
      border: `1px solid ${B.colors.border}`,
      borderRadius: 10,
      padding: "12px 14px",
    }}
  >
    <div
      style={{
        fontSize: 9,
        fontWeight: 700,
        color: B.colors.text.light,
        textTransform: "uppercase",
        letterSpacing: "0.16em",
        marginBottom: 6,
      }}
    >
      {label}
    </div>
    <div
      style={{
        fontSize: 13,
        fontWeight: 600,
        color: B.colors.text.dark,
        lineHeight: 1.3,
      }}
    >
      {value}
    </div>
  </div>
);

type Props = { model: PdfExportModel; pageNumber: number };

export const PdfExecutiveSummary = ({ model, pageNumber }: Props) => {
  const { report, kpis, createdByName, updatedByName, formattedMonth } = model;
  const { payload } = report;

  const kpiItems: KpiBlockProps[] = [
    {
      label: "Avg Total Volume",
      value: kpis.avgTotalVolume !== null ? String(kpis.avgTotalVolume) : "—",
      unit: "min per week",
      accent: B.colors.primary,
    },
    {
      label: "Avg High Intensity",
      value:
        kpis.avgHighIntensity !== null ? `${kpis.avgHighIntensity}%` : "—",
      unit: "of training",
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

  const metaItems = [
    { label: "Report Type", value: model.reportTypeLabel },
    { label: "Period", value: formattedMonth },
    {
      label: "Phase",
      value: payload.metadata.phase || "—",
    },
    {
      label: "Coach",
      value: payload.metadata.coach || "—",
    },
    {
      label: "Target",
      value: `${report.targetName} (${report.targetType})`,
    },
    {
      label: "Active Weeks",
      value: String(model.activeWeeks.length),
    },
    { label: "Created by", value: createdByName },
    { label: "Updated by", value: updatedByName },
  ];

  const sectionCounts = [
    {
      label: "Physical",
      count: payload.sections.physical.filter((r) =>
        Object.values(r.values).some((v) => v !== null && v !== false && v !== ""),
      ).length,
      accent: B.colors.primary,
    },
    {
      label: "Technical",
      count: payload.sections.technical.filter((r) =>
        Object.values(r.values).some((v) => v !== null && v !== false && v !== ""),
      ).length,
      accent: "#7c3aed",
    },
    {
      label: "Tactical",
      count: payload.sections.tactical.filter((r) =>
        Object.values(r.values).some((v) => v !== null && v !== false && v !== ""),
      ).length,
      accent: "#0d9488",
    },
    {
      label: "Testing",
      count: payload.sections.testingData.filter((r) =>
        Object.values(r.values).some((v) => v === true),
      ).length,
      accent: "#d97706",
    },
    {
      label: "Wellness",
      count: payload.sections.wellness.filter((r) =>
        Object.values(r.values).some((v) => v !== null && v !== false && v !== ""),
      ).length,
      accent: "#059669",
    },
  ];

  return (
    <PdfInnerPage
      pageId="executive-summary"
      model={model}
      pageLabel="Executive Summary"
      pageNumber={pageNumber}
      accentColor={B.colors.primary}
    >
      <PdfSectionHeading
        overline="Performance Report"
        title="Executive Summary"
        description={`${model.reportTypeLabel} · ${formattedMonth}`}
        accentColor={B.colors.primary}
      />

      {/* KPI row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 28 }}>
        {kpiItems.map((item) => (
          <KpiBlock key={item.label} {...item} />
        ))}
      </div>

      {/* Separator */}
      <div
        style={{
          height: 1,
          background: B.colors.border,
          marginBottom: 22,
        }}
      />

      {/* Report metadata grid */}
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
        Report Details
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr 1fr",
          gap: 8,
          marginBottom: 28,
        }}
      >
        {metaItems.map((item) => (
          <MetaCard key={item.label} label={item.label} value={item.value} />
        ))}
      </div>

      {/* Separator */}
      <div
        style={{
          height: 1,
          background: B.colors.border,
          marginBottom: 22,
        }}
      />

      {/* Section data overview */}
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: B.colors.text.light,
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          marginBottom: 14,
        }}
      >
        Data Coverage by Section
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 28 }}>
        {sectionCounts.map((s) => (
          <div
            key={s.label}
            style={{
              flex: 1,
              background: B.colors.surface,
              border: `1px solid ${B.colors.border}`,
              borderRadius: 12,
              padding: "14px 14px",
              borderLeft: `4px solid ${s.accent}`,
            }}
          >
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: B.colors.text.light,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                marginBottom: 8,
              }}
            >
              {s.label}
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: s.accent,
                lineHeight: 1,
                marginBottom: 4,
              }}
            >
              {s.count}
            </div>
            <div style={{ fontSize: 10, color: B.colors.text.light }}>
              metrics with data
            </div>
          </div>
        ))}
      </div>

      {/* Notes block */}
      {payload.metadata.notes ? (
        <>
          <div
            style={{
              height: 1,
              background: B.colors.border,
              marginBottom: 22,
            }}
          />
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: B.colors.text.light,
              textTransform: "uppercase",
              letterSpacing: "0.18em",
              marginBottom: 10,
            }}
          >
            Report Notes
          </div>
          <div
            style={{
              background: B.colors.surface,
              border: `1px solid ${B.colors.border}`,
              borderRadius: 12,
              padding: "16px 18px",
            }}
          >
            <p
              style={{
                fontSize: 13,
                color: B.colors.text.body,
                lineHeight: 1.65,
                whiteSpace: "pre-wrap",
                margin: 0,
              }}
            >
              {payload.metadata.notes}
            </p>
          </div>
        </>
      ) : null}
    </PdfInnerPage>
  );
};
