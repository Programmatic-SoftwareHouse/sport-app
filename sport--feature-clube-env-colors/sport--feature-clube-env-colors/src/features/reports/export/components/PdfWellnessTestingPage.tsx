import { PDF_BRAND } from "../branding";
import { PdfInnerPage, PdfSectionHeading } from "./PdfInnerPage";
import { PdfWellnessChart } from "../charts/PdfWellnessChart";
import { PdfTestingGrid } from "../charts/PdfTestingGrid";
import { getWellnessChartData } from "@/features/reports/mesocycle-chart-helpers";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;

type Props = { model: PdfExportModel; pageNumber: number };

export const PdfWellnessTestingPage = ({ model, pageNumber }: Props) => {
  const wellnessData = getWellnessChartData(model.report.payload);
  const { payload } = model.report;

  const wellnessTotals = payload.sections.wellness.map((row) => {
    const values = Object.values(row.values).filter(
      (v) => typeof v === "number" && v !== null,
    ) as number[];
    const avg =
      values.length > 0
        ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
        : null;
    return { label: row.label, unit: row.metricNote, avg };
  });

  const completedTests = payload.sections.testingData.filter((row) =>
    Object.values(row.values).some((v) => v === true),
  ).length;

  return (
    <PdfInnerPage
      pageId="wellness-testing"
      model={model}
      pageLabel="Wellness & Testing"
      pageNumber={pageNumber}
      accentColor="#059669"
    >
      {/* ─ Wellness section ─ */}
      <PdfSectionHeading
        overline="Section 4"
        title="Wellness & Recovery"
        description="RPE targets and ice bath recovery sessions across the mesocycle."
        accentColor="#059669"
      />

      <div
        style={{
          display: "flex",
          gap: 16,
          marginBottom: 24,
          alignItems: "flex-start",
        }}
      >
        {/* Wellness chart */}
        <div
          style={{
            flex: "0 0 600px",
            background: B.colors.surface,
            border: `1px solid ${B.colors.border}`,
            borderRadius: 16,
            padding: "18px 14px 10px",
          }}
        >
          <PdfWellnessChart payload={payload} />
        </div>

        {/* Wellness summary cards (right) */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {wellnessTotals.map((w) => (
            <div
              key={w.label}
              style={{
                background: B.colors.white,
                border: `1px solid ${B.colors.border}`,
                borderRadius: 12,
                padding: "14px 14px",
                borderLeft: `4px solid #059669`,
              }}
            >
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  color: B.colors.text.light,
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  marginBottom: 6,
                }}
              >
                {w.label}
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: w.avg !== null ? "#059669" : B.colors.text.light,
                  lineHeight: 1,
                  marginBottom: 3,
                }}
              >
                {w.avg !== null ? w.avg : "—"}
              </div>
              <div style={{ fontSize: 10, color: B.colors.text.light }}>
                avg · {w.unit}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─ Separator ─ */}
      <div
        style={{
          height: 1,
          background: B.colors.border,
          marginBottom: 22,
        }}
      />

      {/* ─ Testing section ─ */}
      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 6,
          }}
        >
          <div
            style={{
              width: 3,
              height: 16,
              borderRadius: 2,
              background: "#d97706",
            }}
          />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: B.colors.text.light,
              textTransform: "uppercase",
              letterSpacing: "0.2em",
            }}
          >
            Section 5
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 16,
            marginBottom: 6,
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: B.colors.text.dark,
            }}
          >
            Testing Summary
          </div>
          {completedTests > 0 ? (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#dcfce7",
                border: "1px solid #a7f3d0",
                borderRadius: 20,
                padding: "3px 12px",
              }}
            >
              <span style={{ fontSize: 12, color: "#059669", fontWeight: 700 }}>
                ✓
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#059669",
                }}
              >
                {completedTests} test{completedTests > 1 ? "s" : ""} completed
              </span>
            </div>
          ) : null}
        </div>
        <div style={{ fontSize: 13, color: B.colors.text.muted }}>
          Assessment and monitoring activity by week.
        </div>
      </div>

      <div
        style={{
          background: B.colors.surface,
          border: `1px solid ${B.colors.border}`,
          borderRadius: 14,
          padding: "18px 20px",
        }}
      >
        <PdfTestingGrid payload={payload} />
      </div>
    </PdfInnerPage>
  );
};
