import type { ReactNode } from "react";
import { PDF_BRAND } from "../branding";
import { PdfInnerPage, PdfSectionHeading } from "./PdfInnerPage";
import {
  PdfTacticalChart,
  PdfTechnicalChart,
} from "../charts/PdfTechnicalTacticalChart";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;

type Props = { model: PdfExportModel; pageNumber: number };

const ChartPanel = ({
  title,
  description,
  accentColor,
  children,
}: {
  title: string;
  description: string;
  accentColor: string;
  children: ReactNode;
}) => (
  <div
    style={{
      flex: 1,
      background: B.colors.surface,
      border: `1px solid ${B.colors.border}`,
      borderRadius: 16,
      padding: "20px 16px 14px",
      borderTop: `3px solid ${accentColor}`,
    }}
  >
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          fontSize: 9,
          fontWeight: 700,
          color: accentColor,
          textTransform: "uppercase",
          letterSpacing: "0.16em",
          marginBottom: 4,
        }}
      >
        {title}
      </div>
      <div style={{ fontSize: 11, color: B.colors.text.muted, lineHeight: 1.4 }}>
        {description}
      </div>
    </div>
    {children}
  </div>
);

export const PdfTechnicalTacticalPage = ({ model, pageNumber }: Props) => {
  const { payload } = model.report;

  return (
    <PdfInnerPage
      pageId="technical-tactical"
      model={model}
      pageLabel="Technical & Tactical"
      pageNumber={pageNumber}
      accentColor="#7c3aed"
    >
      <PdfSectionHeading
        overline="Section 3"
        title="Technical & Tactical"
        description="Weekly distribution of technical skills work and tactical session emphasis across the mesocycle."
        accentColor="#7c3aed"
      />

      {/* Side-by-side charts */}
      <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
        <ChartPanel
          title="Technical Emphasis"
          description="Ball work, drills, set pieces and video analysis sessions."
          accentColor="#1d7ad4"
        >
          <PdfTechnicalChart payload={payload} />
        </ChartPanel>
        <ChartPanel
          title="Tactical Emphasis"
          description="Positional play, game scenarios and match scrimmage sessions."
          accentColor="#0d9488"
        >
          <PdfTacticalChart payload={payload} />
        </ChartPanel>
      </div>

      {/* Technical metrics table */}
      <div
        style={{
          height: 1,
          background: B.colors.border,
          marginBottom: 20,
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
        Technical & Tactical Metrics
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Technical metrics */}
        <div
          style={{
            background: B.colors.white,
            border: `1px solid ${B.colors.border}`,
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "#1d7ad4",
              padding: "10px 14px",
              fontSize: 10,
              fontWeight: 700,
              color: B.colors.white,
              textTransform: "uppercase",
              letterSpacing: "0.12em",
            }}
          >
            Technical
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {payload.sections.technical.map((row, i) => {
                const total = Object.values(row.values).reduce<number>(
                  (sum, v) =>
                    typeof v === "number" && v !== null ? sum + v : sum,
                  0,
                );
                return (
                  <tr
                    key={row.key}
                    style={{ background: i % 2 === 0 ? B.colors.white : B.colors.surface }}
                  >
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 12,
                        color: B.colors.text.body,
                        fontWeight: 500,
                        borderBottom: `1px solid ${B.colors.border}`,
                      }}
                    >
                      {row.label}
                    </td>
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 11,
                        color: B.colors.text.muted,
                        borderBottom: `1px solid ${B.colors.border}`,
                        textAlign: "center",
                      }}
                    >
                      {row.metricNote}
                    </td>
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 13,
                        fontWeight: 700,
                        color: total > 0 ? "#1d7ad4" : B.colors.text.light,
                        borderBottom: `1px solid ${B.colors.border}`,
                        textAlign: "right",
                      }}
                    >
                      {total > 0 ? total : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Tactical metrics */}
        <div
          style={{
            background: B.colors.white,
            border: `1px solid ${B.colors.border}`,
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "#0d9488",
              padding: "10px 14px",
              fontSize: 10,
              fontWeight: 700,
              color: B.colors.white,
              textTransform: "uppercase",
              letterSpacing: "0.12em",
            }}
          >
            Tactical
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {payload.sections.tactical.map((row, i) => {
                const total = Object.values(row.values).reduce<number>(
                  (sum, v) =>
                    typeof v === "number" && v !== null ? sum + v : sum,
                  0,
                );
                return (
                  <tr
                    key={row.key}
                    style={{ background: i % 2 === 0 ? B.colors.white : B.colors.surface }}
                  >
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 12,
                        color: B.colors.text.body,
                        fontWeight: 500,
                        borderBottom: `1px solid ${B.colors.border}`,
                      }}
                    >
                      {row.label}
                    </td>
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 11,
                        color: B.colors.text.muted,
                        borderBottom: `1px solid ${B.colors.border}`,
                        textAlign: "center",
                      }}
                    >
                      {row.metricNote}
                    </td>
                    <td
                      style={{
                        padding: "9px 14px",
                        fontSize: 13,
                        fontWeight: 700,
                        color: total > 0 ? "#0d9488" : B.colors.text.light,
                        borderBottom: `1px solid ${B.colors.border}`,
                        textAlign: "right",
                      }}
                    >
                      {total > 0 ? total : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </PdfInnerPage>
  );
};
