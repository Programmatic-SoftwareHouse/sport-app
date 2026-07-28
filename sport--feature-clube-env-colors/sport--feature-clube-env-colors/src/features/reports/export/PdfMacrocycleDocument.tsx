import type { ReactNode } from "react";
import { PDF_BRAND } from "@/features/reports/export/branding";
import { PdfPageHeader } from "@/features/reports/export/components/PdfPageHeader";
import { PdfPageFooter } from "@/features/reports/export/components/PdfPageFooter";
import { formatDateShort } from "@/features/reports/export/export-helpers";
import {
  getMacrocyclePhaseDistribution,
  getOrderedMacrocycleWeeks,
  MACROCYCLE_PHASE_COLORS,
  MACROCYCLE_PHASE_LABELS,
  MACROCYCLE_PHASE_ORDER,
} from "@/features/reports/macrocycle-chart-helpers";
import type { MacrocyclePeriodizationReport } from "@/types/reports";

const B = PDF_BRAND;
const REPORT_TYPE_LABEL = "Macrocycle Periodization";

// ─── Helpers ──────────────────────────────────────────────────────────────

const formatMonth = (month: string) => {
  if (!month) return "—";
  try {
    const [year, value] = month.split("-");
    if (!year || !value) return month;
    return new Date(Number(year), Number(value) - 1, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  } catch {
    return month;
  }
};

// ─── Shared building blocks ────────────────────────────────────────────────

/**
 * Mirrors PdfInnerPage but for macrocycle (takes individual props instead of PdfExportModel)
 */
const MacrocycleInnerPage = ({
  pageId,
  pageLabel,
  pageNumber,
  logoSrc,
  reportTitle,
  generatedAt,
  accentColor,
  children,
}: {
  pageId: string;
  pageLabel: string;
  pageNumber: number;
  logoSrc: string;
  reportTitle: string;
  generatedAt: string;
  accentColor?: string;
  children: ReactNode;
}) => (
  <div
    data-pdf-page={pageId}
    style={{
      width: B.page.width,
      height: B.page.height,
      background: B.colors.white,
      position: "relative",
      fontFamily: B.font,
      boxSizing: "border-box",
      overflow: "hidden",
    }}
  >
    <PdfPageHeader
      logoSrc={logoSrc}
      reportTitle={reportTitle}
      pageLabel={pageLabel}
      pageNumber={pageNumber}
    />

    {accentColor ? (
      <div
        style={{
          position: "absolute",
          top: B.page.headerHeight,
          left: 0,
          width: 4,
          bottom: B.page.footerHeight,
          background: accentColor,
        }}
      />
    ) : null}

    <div
      style={{
        position: "absolute",
        top: B.page.headerHeight,
        left: B.page.paddingX,
        right: B.page.paddingX,
        bottom: B.page.footerHeight,
        paddingTop: 28,
        paddingBottom: 24,
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {children}
    </div>

    <PdfPageFooter generatedAt={generatedAt} reportType={REPORT_TYPE_LABEL} />
  </div>
);

/** Mirrors PdfSectionHeading */
const SectionHeading = ({
  overline,
  title,
  description,
  accentColor = B.colors.primary,
}: {
  overline: string;
  title: string;
  description?: string;
  accentColor?: string;
}) => (
  <div style={{ marginBottom: 24 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
      <div style={{ width: 3, height: 16, borderRadius: 2, background: accentColor }} />
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: B.colors.text.light,
          textTransform: "uppercase",
          letterSpacing: "0.2em",
        }}
      >
        {overline}
      </span>
    </div>
    <div
      style={{
        fontSize: 24,
        fontWeight: 800,
        color: B.colors.text.dark,
        lineHeight: 1.2,
        marginBottom: description ? 8 : 0,
      }}
    >
      {title}
    </div>
    {description ? (
      <div style={{ fontSize: 13, color: B.colors.text.muted, lineHeight: 1.5 }}>{description}</div>
    ) : null}
  </div>
);

/** Mirrors KpiBlock in PdfExecutiveSummary */
const KpiBlock = ({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: string;
  unit?: string;
  accent: string;
}) => (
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
      <div style={{ fontSize: 10, color: B.colors.text.light, marginTop: 4 }}>{unit}</div>
    ) : null}
  </div>
);

/** Mirrors MetaCard in PdfExecutiveSummary */
const MetaCard = ({ label, value }: { label: string; value: string }) => (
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
    <div style={{ fontSize: 13, fontWeight: 600, color: B.colors.text.dark, lineHeight: 1.3 }}>
      {value}
    </div>
  </div>
);

// ─── Page 1: Cover ────────────────────────────────────────────────────────

const MacrocycleCoverPage = ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt,
}: {
  report: MacrocyclePeriodizationReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
}) => {
  const { payload } = report;
  const formattedMonth = formatMonth(payload.metadata.month);
  const targetTypeLabel =
    report.targetType.charAt(0).toUpperCase() + report.targetType.slice(1);

  const kpiItems = [
    {
      label: "Total Players",
      value: String(payload.keyMetrics.totalPlayers),
      unit: "players",
      accent: B.colors.primary,
    },
    {
      label: "Groups",
      value: String(payload.keyMetrics.groups),
      unit: "training groups",
      accent: "#1d7ad4",
    },
    {
      label: "Sessions / Wk",
      value: String(payload.keyMetrics.sessionsPerWeekAvg),
      unit: "avg per week",
      accent: "#7c3aed",
    },
    {
      label: "Weeks / Cycle",
      value: String(payload.keyMetrics.weeksPerCycle),
      unit: "total weeks",
      accent: B.colors.secondary,
    },
  ];

  const orderedWeeks = getOrderedMacrocycleWeeks(payload.weeks);

  return (
    <div
      data-pdf-page="macrocycle-cover"
      style={{
        width: B.page.width,
        height: B.page.height,
        background: "#002244",
        position: "relative",
        overflow: "hidden",
        fontFamily: B.font,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ─ Decorative background shapes ─ */}
      <div
        style={{
          position: "absolute",
          right: -80,
          top: 40,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: "rgba(0,51,141,0.18)",
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 60,
          bottom: 280,
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: "rgba(218,26,46,0.06)",
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -80,
          bottom: 160,
          width: 340,
          height: 340,
          borderRadius: "50%",
          background: "rgba(0,51,141,0.1)",
          zIndex: 0,
        }}
      />

      {/* ─ Left red accent bar ─ */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          width: 6,
          background: B.colors.secondary,
          zIndex: 2,
        }}
      />

      {/* ─ Content column ─ */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          paddingLeft: B.page.paddingX + 6,
          paddingRight: B.page.paddingX,
          paddingTop: 52,
          paddingBottom: 0,
          boxSizing: "border-box",
        }}
      >
        {/* Logo row */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img
            src={logoSrc}
            alt="Logo"
            style={{ height: 52, width: "auto", objectFit: "contain" }}
            crossOrigin="anonymous"
          />
          <div style={{ width: 1, height: 40, background: "rgba(255,255,255,0.15)" }} />
          <div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: B.colors.secondary,
                textTransform: "uppercase",
                letterSpacing: "0.22em",
              }}
            >
              Sports Performance
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 3 }}>
              Analytics & Reporting Platform
            </div>
          </div>
        </div>

        {/* Separator */}
        <div
          style={{ height: 1, background: "rgba(255,255,255,0.1)", marginTop: 28, marginBottom: 28 }}
        />

        {/* Report type badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: "rgba(218,26,46,0.12)",
            border: "1px solid rgba(218,26,46,0.25)",
            borderRadius: 20,
            padding: "5px 14px",
            marginBottom: 18,
            alignSelf: "flex-start",
          }}
        >
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: B.colors.secondary }} />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "rgba(255,255,255,0.75)",
              textTransform: "uppercase",
              letterSpacing: "0.18em",
            }}
          >
            {REPORT_TYPE_LABEL}
          </span>
        </div>

        {/* Main title */}
        <div
          style={{
            fontSize: 42,
            fontWeight: 800,
            color: B.colors.white,
            lineHeight: 1.1,
            marginBottom: 14,
            maxWidth: 820,
          }}
        >
          {report.title}
        </div>

        {/* Cycle + month */}
        <div style={{ fontSize: 16, color: "rgba(255,255,255,0.5)", marginBottom: 28 }}>
          {payload.metadata.cycleLabel
            ? `${payload.metadata.cycleLabel} · ${formattedMonth}`
            : formattedMonth}
        </div>

        {/* Separator */}
        <div style={{ height: 1, background: "rgba(255,255,255,0.1)", marginBottom: 24 }} />

        {/* Target + Coach */}
        <div style={{ display: "flex", gap: 0, marginBottom: 36 }}>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: "rgba(255,255,255,0.32)",
                textTransform: "uppercase",
                letterSpacing: "0.2em",
                marginBottom: 8,
              }}
            >
              Target
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: B.colors.white, lineHeight: 1.2 }}>
              {report.targetName}
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>
              {targetTypeLabel}
            </div>
          </div>
          {payload.metadata.coach ? (
            <div
              style={{
                flex: 1,
                paddingLeft: 36,
                borderLeft: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.32)",
                  textTransform: "uppercase",
                  letterSpacing: "0.2em",
                  marginBottom: 8,
                }}
              >
                Head Coach
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: B.colors.white, lineHeight: 1.2 }}>
                {payload.metadata.coach}
              </div>
              {payload.metadata.groupName ? (
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>
                  {payload.metadata.groupName}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* KPI section */}
        <div style={{ marginBottom: 28 }}>
          <div
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: "rgba(255,255,255,0.28)",
              textTransform: "uppercase",
              letterSpacing: "0.22em",
              marginBottom: 12,
            }}
          >
            Key Performance Indicators
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {kpiItems.map((item) => (
              <div
                key={item.label}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.09)",
                  borderRadius: 12,
                  padding: "16px 12px",
                  borderTop: `3px solid ${item.accent}`,
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    fontWeight: 600,
                    color: "rgba(255,255,255,0.32)",
                    textTransform: "uppercase",
                    letterSpacing: "0.14em",
                    marginBottom: 10,
                  }}
                >
                  {item.label}
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 800,
                    color: B.colors.white,
                    lineHeight: 1,
                    marginBottom: 6,
                  }}
                >
                  {item.value}
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.28)" }}>{item.unit}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Week strip */}
        <div style={{ marginBottom: 28 }}>
          <div
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: "rgba(255,255,255,0.28)",
              textTransform: "uppercase",
              letterSpacing: "0.22em",
              marginBottom: 12,
            }}
          >
            Training Weeks
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            {orderedWeeks.map((week) => (
              <div
                key={week}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  padding: "6px 10px",
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    color: "rgba(255,255,255,0.3)",
                    fontWeight: 600,
                    marginBottom: 2,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                  }}
                >
                  {payload.weeks[week]}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        {payload.metadata.notes ? (
          <div
            style={{
              marginBottom: 24,
              padding: "16px 18px",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 12,
            }}
          >
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: "rgba(255,255,255,0.28)",
                textTransform: "uppercase",
                letterSpacing: "0.18em",
                marginBottom: 8,
              }}
            >
              Notes
            </div>
            <div
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.55)",
                lineHeight: 1.65,
                whiteSpace: "pre-wrap",
              }}
            >
              {payload.metadata.notes}
            </div>
          </div>
        ) : null}

        <div style={{ flex: 1 }} />

        {/* Separator */}
        <div style={{ height: 1, background: "rgba(255,255,255,0.1)", marginBottom: 20 }} />

        {/* Bottom metadata grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr 1fr",
            gap: 10,
            marginBottom: 22,
          }}
        >
          {[
            { label: "Period", value: formattedMonth },
            { label: "Created by", value: createdByName },
            { label: "Updated by", value: updatedByName },
            { label: "Generated", value: formatDateShort(generatedAt) },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 10,
                padding: "12px 14px",
              }}
            >
              <div
                style={{
                  fontSize: 8,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.28)",
                  textTransform: "uppercase",
                  letterSpacing: "0.2em",
                  marginBottom: 7,
                }}
              >
                {item.label}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.78)" }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Red bottom bar */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 6,
          background: B.colors.secondary,
          zIndex: 2,
        }}
      />
    </div>
  );
};

// ─── Page 2: Executive Summary ─────────────────────────────────────────────

const MacrocycleExecutiveSummary = ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt,
}: {
  report: MacrocyclePeriodizationReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
}) => {
  const { payload } = report;
  const formattedMonth = formatMonth(payload.metadata.month);

  const kpiItems = [
    { label: "Total Players", value: String(payload.keyMetrics.totalPlayers), unit: "players", accent: B.colors.primary },
    { label: "Groups", value: String(payload.keyMetrics.groups), unit: "training groups", accent: "#1d7ad4" },
    { label: "Sessions / Wk", value: String(payload.keyMetrics.sessionsPerWeekAvg), unit: "avg per week", accent: "#7c3aed" },
    { label: "Weeks / Cycle", value: String(payload.keyMetrics.weeksPerCycle), unit: "total weeks", accent: B.colors.secondary },
  ];

  const metaItems = [
    { label: "Report Type", value: REPORT_TYPE_LABEL },
    { label: "Period", value: formattedMonth },
    { label: "Cycle", value: payload.metadata.cycleLabel || "—" },
    { label: "Coach", value: payload.metadata.coach || "—" },
    { label: "Group", value: payload.metadata.groupName || report.targetName },
    { label: "Target", value: `${report.targetName} (${report.targetType})` },
    { label: "Created by", value: createdByName },
    { label: "Updated by", value: updatedByName },
  ];

  const phaseDistribution = getMacrocyclePhaseDistribution(payload);
  const phasesWithData = phaseDistribution.filter((p) => p.count > 0);

  return (
    <MacrocycleInnerPage
      pageId="macrocycle-summary"
      pageLabel="Executive Summary"
      pageNumber={2}
      logoSrc={logoSrc}
      reportTitle={report.title}
      generatedAt={generatedAt}
      accentColor={B.colors.primary}
    >
      <SectionHeading
        overline="Macrocycle Report"
        title="Executive Summary"
        description={`${REPORT_TYPE_LABEL} · ${formattedMonth}`}
        accentColor={B.colors.primary}
      />

      {/* KPI row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 28 }}>
        {kpiItems.map((item) => (
          <KpiBlock key={item.label} {...item} />
        ))}
      </div>

      {/* Separator */}
      <div style={{ height: 1, background: B.colors.border, marginBottom: 22 }} />

      {/* Metadata grid */}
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
      <div style={{ height: 1, background: B.colors.border, marginBottom: 22 }} />

      {/* Phase coverage */}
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
        Phase Coverage
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 28 }}>
        {phasesWithData.map((p) => (
          <div
            key={p.phase}
            style={{
              flex: 1,
              background: B.colors.surface,
              border: `1px solid ${B.colors.border}`,
              borderRadius: 12,
              padding: "14px 14px",
              borderLeft: `4px solid ${p.color}`,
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
              {p.phase}
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: p.color,
                lineHeight: 1,
                marginBottom: 4,
              }}
            >
              {p.count}
            </div>
            <div style={{ fontSize: 10, color: B.colors.text.light }}>
              {MACROCYCLE_PHASE_LABELS[p.phase]}
            </div>
          </div>
        ))}
      </div>

      {/* Notes block */}
      {payload.metadata.notes ? (
        <>
          <div style={{ height: 1, background: B.colors.border, marginBottom: 22 }} />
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
    </MacrocycleInnerPage>
  );
};

// ─── Page 3: Phase Distribution ────────────────────────────────────────────

const MacrocyclePhaseOverviewPage = ({
  report,
  logoSrc,
  generatedAt,
}: {
  report: MacrocyclePeriodizationReport;
  logoSrc: string;
  generatedAt: string;
}) => {
  const phaseDistribution = getMacrocyclePhaseDistribution(report.payload);
  const totalCells = phaseDistribution.reduce((sum, p) => sum + p.count, 0);
  const orderedWeeks = getOrderedMacrocycleWeeks(report.payload.weeks);
  const groupRow = report.payload.rows[0];

  return (
    <MacrocycleInnerPage
      pageId="macrocycle-phases"
      pageLabel="Phase Overview"
      pageNumber={3}
      logoSrc={logoSrc}
      reportTitle={report.title}
      generatedAt={generatedAt}
      accentColor={B.colors.secondary}
    >
      <SectionHeading
        overline="Section 1"
        title="Phase Distribution"
        description="Count of phase assignments across all rows and weeks."
        accentColor={B.colors.secondary}
      />

      {/* Phase bars */}
      <div style={{ marginBottom: 28 }}>
        {phaseDistribution.map((p) => {
          const pct = totalCells > 0 ? Math.round((p.count / totalCells) * 100) : 0;
          return (
            <div key={p.phase} style={{ marginBottom: 14 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 6,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      minWidth: 40,
                      borderRadius: 6,
                      padding: "3px 8px",
                      background: p.color,
                      color: "#fff",
                      fontSize: 10,
                      fontWeight: 700,
                      textAlign: "center",
                    }}
                  >
                    {p.phase}
                  </div>
                  <span style={{ fontSize: 12, color: B.colors.text.body, fontWeight: 600 }}>
                    {MACROCYCLE_PHASE_LABELS[p.phase]}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: B.colors.text.dark }}>
                    {p.count}
                  </span>
                  <span style={{ fontSize: 11, color: B.colors.text.light, minWidth: 32 }}>
                    {pct}%
                  </span>
                </div>
              </div>
              <div
                style={{
                  height: 12,
                  borderRadius: 6,
                  background: B.colors.border,
                  overflow: "hidden",
                }}
              >
                <div style={{ width: `${pct}%`, height: "100%", background: p.color }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Separator */}
      <div style={{ height: 1, background: B.colors.border, marginBottom: 22 }} />

      {/* Group row phase timeline */}
      {groupRow ? (
        <>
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
            Group Phase Timeline — {groupRow.label}
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {orderedWeeks.map((week) => {
              const phase = groupRow.values[week];
              return (
                <div key={week} style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: 9,
                      color: B.colors.text.light,
                      marginBottom: 4,
                      fontWeight: 600,
                    }}
                  >
                    {report.payload.weeks[week]}
                  </div>
                  <div
                    style={{
                      width: 42,
                      height: 36,
                      borderRadius: 8,
                      background: MACROCYCLE_PHASE_COLORS[phase],
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    {phase}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </MacrocycleInnerPage>
  );
};

// ─── Page 4: Periodization Matrix ─────────────────────────────────────────

const MacrocycleMatrixPage = ({
  report,
  logoSrc,
  generatedAt,
}: {
  report: MacrocyclePeriodizationReport;
  logoSrc: string;
  generatedAt: string;
}) => {
  const { payload } = report;
  const orderedWeeks = getOrderedMacrocycleWeeks(payload.weeks);

  return (
    <MacrocycleInnerPage
      pageId="macrocycle-matrix"
      pageLabel="Periodization Matrix"
      pageNumber={4}
      logoSrc={logoSrc}
      reportTitle={report.title}
      generatedAt={generatedAt}
      accentColor={B.colors.primary}
    >
      <SectionHeading
        overline="Section 2"
        title="Periodization Matrix"
        description="Full phase assignment grid for all rows across the macrocycle weeks."
        accentColor={B.colors.primary}
      />

      {/* Month band header */}
      <div
        style={{
          background: B.colors.surface,
          border: `1px solid ${B.colors.border}`,
          borderRadius: 14,
          overflow: "hidden",
          marginBottom: 20,
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10 }}>
          <thead>
            {/* Month bands */}
            <tr style={{ background: "#071b3a" }}>
              <th
                style={{
                  padding: "8px 10px",
                  textAlign: "left",
                  color: "rgba(255,255,255,0.6)",
                  fontWeight: 700,
                  fontSize: 10,
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  width: 140,
                }}
              >
                Row
              </th>
              {payload.monthBands.map((band) => (
                <th
                  key={band.month}
                  colSpan={band.weeks.length}
                  style={{
                    padding: "8px 6px",
                    textAlign: "center",
                    color: "rgba(255,255,255,0.8)",
                    fontWeight: 700,
                    fontSize: 10,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    borderLeft: "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  {band.month}
                </th>
              ))}
            </tr>
            {/* Week labels */}
            <tr style={{ background: "#0f2b52" }}>
              <th
                style={{
                  padding: "6px 10px",
                  textAlign: "left",
                  color: "rgba(255,255,255,0.5)",
                  fontWeight: 600,
                  fontSize: 9,
                }}
              >
                Cycle
              </th>
              {orderedWeeks.map((week) => (
                <th
                  key={week}
                  style={{
                    padding: "6px 4px",
                    textAlign: "center",
                    color: "rgba(255,255,255,0.6)",
                    fontWeight: 600,
                    fontSize: 9,
                    borderLeft: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {payload.weeks[week]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {payload.rows.map((row, rowIndex) => (
              <tr
                key={row.key}
                style={{ background: rowIndex % 2 === 0 ? B.colors.white : "#f9fbff" }}
              >
                <td
                  style={{
                    padding: "7px 10px",
                    borderTop: `1px solid ${B.colors.border}`,
                    fontSize: 11,
                    fontWeight: 600,
                    color: B.colors.text.dark,
                  }}
                >
                  {row.label}
                </td>
                {orderedWeeks.map((week) => {
                  const phase = row.values[week];
                  return (
                    <td
                      key={`${row.key}-${week}`}
                      style={{
                        padding: "7px 3px",
                        borderTop: `1px solid ${B.colors.border}`,
                        textAlign: "center",
                        borderLeft: `1px solid ${B.colors.border}`,
                      }}
                    >
                      <div
                        style={{
                          borderRadius: 5,
                          padding: "3px 4px",
                          background: MACROCYCLE_PHASE_COLORS[phase],
                          color: "#fff",
                          fontSize: 9,
                          fontWeight: 800,
                          textAlign: "center",
                        }}
                      >
                        {phase}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phase legend */}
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
        Phase Legend
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        {MACROCYCLE_PHASE_ORDER.map((phase) => (
          <div
            key={phase}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: B.colors.surface,
              border: `1px solid ${B.colors.border}`,
              borderRadius: 10,
              padding: "10px 12px",
              borderLeft: `4px solid ${MACROCYCLE_PHASE_COLORS[phase]}`,
            }}
          >
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: MACROCYCLE_PHASE_COLORS[phase] }}>
                {phase}
              </div>
              <div style={{ fontSize: 10, color: B.colors.text.body, marginTop: 2 }}>
                {MACROCYCLE_PHASE_LABELS[phase]}
              </div>
            </div>
          </div>
        ))}
      </div>
    </MacrocycleInnerPage>
  );
};

// ─── Root document ─────────────────────────────────────────────────────────

type Props = {
  report: MacrocyclePeriodizationReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
};

/**
 * Root document for the macrocycle periodization PDF export.
 *
 * Page order:
 *   1 — Cover
 *   2 — Executive Summary
 *   3 — Phase Distribution
 *   4 — Periodization Matrix
 */
export const PdfMacrocycleDocument = ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt,
}: Props) => (
  <div style={{ background: "#e8ecf3" }}>
    <MacrocycleCoverPage
      report={report}
      logoSrc={logoSrc}
      createdByName={createdByName}
      updatedByName={updatedByName}
      generatedAt={generatedAt}
    />
    <MacrocycleExecutiveSummary
      report={report}
      logoSrc={logoSrc}
      createdByName={createdByName}
      updatedByName={updatedByName}
      generatedAt={generatedAt}
    />
    <MacrocyclePhaseOverviewPage
      report={report}
      logoSrc={logoSrc}
      generatedAt={generatedAt}
    />
    <MacrocycleMatrixPage
      report={report}
      logoSrc={logoSrc}
      generatedAt={generatedAt}
    />
  </div>
);
