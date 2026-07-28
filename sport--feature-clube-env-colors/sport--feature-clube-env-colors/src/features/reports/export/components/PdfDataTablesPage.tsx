import { PDF_BRAND } from "../branding";
import { PdfInnerPage } from "./PdfInnerPage";
import { valueOrDash } from "../export-helpers";
import type { PdfExportModel } from "../export-types";
import type { MesocycleRow, WeekKey } from "@/types/reports";
import type { WeeklyLabel } from "@/features/reports/mesocycle-chart-helpers";

const B = PDF_BRAND;

type SectionTableProps = {
  title: string;
  rows: MesocycleRow[];
  activeWeeks: WeeklyLabel[];
  accentColor: string;
};

const SectionTable = ({
  title,
  rows,
  activeWeeks,
  accentColor,
}: SectionTableProps) => {
  const visibleRows = rows.filter((row) => {
    if (activeWeeks.length < 5) {
      const week5Active = activeWeeks.some((w) => w.key === "week5");
      if (!week5Active) return true;
    }
    return true;
  });

  return (
    <div style={{ marginBottom: 24 }}>
      {/* Section header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: accentColor,
          borderRadius: "10px 10px 0 0",
          padding: "10px 14px",
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: B.colors.white,
            textTransform: "uppercase",
            letterSpacing: "0.14em",
          }}
        >
          {title}
        </span>
      </div>

      {/* Table */}
      <div
        style={{
          border: `1px solid ${B.colors.border}`,
          borderTop: "none",
          borderRadius: "0 0 10px 10px",
          overflow: "hidden",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#eef2fb" }}>
              <th
                style={{
                  padding: "8px 12px",
                  textAlign: "left",
                  fontSize: 9,
                  fontWeight: 700,
                  color: B.colors.text.light,
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  borderBottom: `1px solid ${B.colors.border}`,
                  width: "22%",
                }}
              >
                Metric
              </th>
              <th
                style={{
                  padding: "8px 10px",
                  textAlign: "left",
                  fontSize: 9,
                  fontWeight: 700,
                  color: B.colors.text.light,
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  borderBottom: `1px solid ${B.colors.border}`,
                  width: "12%",
                }}
              >
                Unit
              </th>
              {activeWeeks.map(({ key, label }) => (
                <th
                  key={key}
                  style={{
                    padding: "8px 10px",
                    textAlign: "center",
                    fontSize: 9,
                    fontWeight: 700,
                    color: accentColor,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    borderBottom: `1px solid ${B.colors.border}`,
                    whiteSpace: "nowrap",
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => (
              <tr
                key={row.key}
                style={{
                  background: i % 2 === 0 ? B.colors.white : "#f9fbff",
                }}
              >
                <td
                  style={{
                    padding: "9px 12px",
                    fontSize: 12,
                    fontWeight: 600,
                    color: B.colors.text.dark,
                    borderBottom: `1px solid ${B.colors.border}`,
                  }}
                >
                  {row.label}
                </td>
                <td
                  style={{
                    padding: "9px 10px",
                    fontSize: 11,
                    color: B.colors.text.muted,
                    borderBottom: `1px solid ${B.colors.border}`,
                  }}
                >
                  {row.metricNote}
                </td>
                {activeWeeks.map(({ key }) => {
                  const val = row.values[key as WeekKey];
                  const display = valueOrDash(val);
                  const isSet = val !== null && val !== false && val !== "";
                  return (
                    <td
                      key={key}
                      style={{
                        padding: "9px 10px",
                        fontSize: 12,
                        color: isSet ? B.colors.text.body : B.colors.text.light,
                        fontWeight: isSet ? 600 : 400,
                        textAlign: "center",
                        borderBottom: `1px solid ${B.colors.border}`,
                      }}
                    >
                      {display}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Page 1: Physical + Technical + Tactical ─────────────────────────────────

type Props = { model: PdfExportModel; pageNumber: number };

export const PdfDataTablesPage1 = ({ model, pageNumber }: Props) => {
  const { payload } = model.report;
  const { activeWeeks } = model;

  return (
    <PdfInnerPage
      pageId="data-tables-1"
      model={model}
      pageLabel="Detailed Data"
      pageNumber={pageNumber}
    >
      <div style={{ marginBottom: 20 }}>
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
              background: B.colors.primary,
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
            Detailed Report Data
          </span>
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: B.colors.text.dark,
            marginBottom: 4,
          }}
        >
          Physical, Technical & Tactical
        </div>
        <div style={{ fontSize: 12, color: B.colors.text.muted }}>
          Week-by-week data for all physical and skills-based metrics.
        </div>
      </div>

      <SectionTable
        title="Physical"
        rows={payload.sections.physical}
        activeWeeks={activeWeeks}
        accentColor={B.colors.primary}
      />
      <SectionTable
        title="Technical"
        rows={payload.sections.technical}
        activeWeeks={activeWeeks}
        accentColor="#1d7ad4"
      />
      <SectionTable
        title="Tactical"
        rows={payload.sections.tactical}
        activeWeeks={activeWeeks}
        accentColor="#0d9488"
      />
    </PdfInnerPage>
  );
};

// ─── Page 2: Testing + Wellness + Coach Notes ─────────────────────────────────

export const PdfDataTablesPage2 = ({ model, pageNumber }: Props) => {
  const { payload } = model.report;
  const { activeWeeks } = model;

  return (
    <PdfInnerPage
      pageId="data-tables-2"
      model={model}
      pageLabel="Detailed Data"
      pageNumber={pageNumber}
    >
      <div style={{ marginBottom: 20 }}>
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
            Detailed Report Data
          </span>
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: B.colors.text.dark,
            marginBottom: 4,
          }}
        >
          Testing, Wellness & Coach Notes
        </div>
        <div style={{ fontSize: 12, color: B.colors.text.muted }}>
          Assessment completion status, wellness metrics and coaching notes.
        </div>
      </div>

      <SectionTable
        title="Testing & Data"
        rows={payload.sections.testingData}
        activeWeeks={activeWeeks}
        accentColor="#d97706"
      />
      <SectionTable
        title="Wellness"
        rows={payload.sections.wellness}
        activeWeeks={activeWeeks}
        accentColor="#059669"
      />

      {/* Coach Notes */}
      <div style={{ marginTop: 4 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: B.colors.tertiary,
            borderRadius: "10px 10px 0 0",
            padding: "10px 14px",
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: B.colors.white,
              textTransform: "uppercase",
              letterSpacing: "0.14em",
            }}
          >
            Coach Notes
          </span>
        </div>
        <div
          style={{
            border: `1px solid ${B.colors.border}`,
            borderTop: "none",
            borderRadius: "0 0 10px 10px",
            padding: "16px 18px",
            background: B.colors.white,
            minHeight: 80,
          }}
        >
          {payload.sections.coachNotes ? (
            <p
              style={{
                fontSize: 13,
                color: B.colors.text.body,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
                margin: 0,
              }}
            >
              {payload.sections.coachNotes}
            </p>
          ) : (
            <p
              style={{
                fontSize: 13,
                color: B.colors.text.light,
                fontStyle: "italic",
                margin: 0,
              }}
            >
              No coach notes recorded for this report.
            </p>
          )}
        </div>
      </div>
    </PdfInnerPage>
  );
};
