import { PDF_BRAND } from "../branding";
import { PdfInnerPage, PdfSectionHeading } from "./PdfInnerPage";
import { PdfPhysicalChart } from "../charts/PdfPhysicalChart";
import { getPhysicalChartData } from "@/features/reports/mesocycle-chart-helpers";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;

type Props = { model: PdfExportModel; pageNumber: number };

export const PdfPhysicalPage = ({ model, pageNumber }: Props) => {
  const data = getPhysicalChartData(model.report.payload);
  const activeWeeks = model.activeWeeks;

  const sessionTypeColors: Record<string, string> = {
    Aerobic: B.colors.chart.aerobic,
    Strength: B.colors.chart.strength,
    "SAQ / Speed": B.colors.chart.saq,
    Recovery: B.colors.chart.recovery,
  };

  const sessionTypes = [
    {
      label: "Aerobic",
      key: "aerobic" as const,
      accent: B.colors.chart.aerobic,
      description: "Base conditioning sessions",
    },
    {
      label: "Strength & Gym",
      key: "strength" as const,
      accent: B.colors.chart.strength,
      description: "Resistance & weight training",
    },
    {
      label: "SAQ / Speed",
      key: "saq" as const,
      accent: B.colors.chart.saq,
      description: "Speed, agility & quickness",
    },
    {
      label: "Recovery",
      key: "recovery" as const,
      accent: B.colors.chart.recovery,
      description: "Active recovery & rest",
    },
  ];

  const totals = sessionTypes.map((st) => ({
    ...st,
    total: data.reduce<number>((sum, d) => sum + (d[st.key] ?? 0), 0),
  }));

  return (
    <PdfInnerPage
      pageId="physical-workload"
      model={model}
      pageLabel="Physical Workload"
      pageNumber={pageNumber}
      accentColor={B.colors.primary}
    >
      <PdfSectionHeading
        overline="Section 2"
        title="Physical Workload"
        description="Session counts by training category across all active weeks."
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
        <PdfPhysicalChart payload={model.report.payload} />
      </div>

      {/* Summary cards row */}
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
        Session Totals
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {totals.map((t) => (
          <div
            key={t.label}
            style={{
              flex: 1,
              background: B.colors.white,
              border: `1px solid ${B.colors.border}`,
              borderRadius: 12,
              padding: "16px 14px",
              borderTop: `3px solid ${t.accent}`,
              boxShadow: "0 2px 6px rgba(0,34,68,0.04)",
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
              {t.label}
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: t.accent,
                lineHeight: 1,
                marginBottom: 4,
              }}
            >
              {t.total > 0 ? t.total : "—"}
            </div>
            <div style={{ fontSize: 10, color: B.colors.text.light }}>
              {t.description}
            </div>
          </div>
        ))}
      </div>

      {/* Week breakdown table */}
      {data.length > 0 && activeWeeks.length > 0 ? (
        <>
          <div
            style={{
              height: 1,
              background: B.colors.border,
              margin: "24px 0 20px",
            }}
          />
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
            Week-by-Week Breakdown
          </div>
          <div
            style={{
              background: B.colors.surface,
              border: `1px solid ${B.colors.border}`,
              borderRadius: 12,
              overflow: "hidden",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#eef2fb" }}>
                  <th
                    style={{
                      padding: "10px 14px",
                      textAlign: "left",
                      fontSize: 10,
                      fontWeight: 700,
                      color: B.colors.text.light,
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                      borderBottom: `1px solid ${B.colors.border}`,
                    }}
                  >
                    Week
                  </th>
                  {sessionTypes.map((st) => (
                    <th
                      key={st.key}
                      style={{
                        padding: "10px 14px",
                        textAlign: "center",
                        fontSize: 10,
                        fontWeight: 700,
                        color: sessionTypeColors[st.label],
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        borderBottom: `1px solid ${B.colors.border}`,
                      }}
                    >
                      {st.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((d, i) => (
                  <tr
                    key={d.week}
                    style={{ background: i % 2 === 0 ? B.colors.white : "#f9fbff" }}
                  >
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 12,
                        fontWeight: 600,
                        color: B.colors.text.dark,
                        borderBottom: `1px solid ${B.colors.border}`,
                      }}
                    >
                      {d.week}
                    </td>
                    {sessionTypes.map((st) => (
                      <td
                        key={st.key}
                        style={{
                          padding: "9px 14px",
                          textAlign: "center",
                          fontSize: 12,
                          color: d[st.key] !== null ? B.colors.text.body : B.colors.text.light,
                          fontWeight: d[st.key] !== null ? 600 : 400,
                          borderBottom: `1px solid ${B.colors.border}`,
                        }}
                      >
                        {d[st.key] !== null ? d[st.key] : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </PdfInnerPage>
  );
};
