import type { ReactNode } from "react";
import { PDF_BRAND } from "@/features/reports/export/branding";
import { PdfPageHeader } from "@/features/reports/export/components/PdfPageHeader";
import { PdfPageFooter } from "@/features/reports/export/components/PdfPageFooter";
import { formatDateShort } from "@/features/reports/export/export-helpers";
import type {
  PlayerPerformanceMetricKey,
  PlayerTestingPerformancePayload,
  PlayerTestingPerformanceReport,
} from "@/types/reports";

const B = PDF_BRAND;
const REPORT_TYPE_LABEL = "Player Testing & Performance Tracking";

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

const avg = (values: (number | null)[]) => {
  const nums = values.filter((v): v is number => v !== null);
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
};

const fmt = (v: number | null | undefined) => (v !== null && v !== undefined ? String(v) : "—");

// ─── Shared page shell ────────────────────────────────────────────────────

const InnerPage = ({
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
    <PdfPageHeader logoSrc={logoSrc} reportTitle={reportTitle} pageLabel={pageLabel} pageNumber={pageNumber} />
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
  <div style={{ marginBottom: 22 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
      <div style={{ width: 3, height: 16, borderRadius: 2, background: accentColor }} />
      <span style={{ fontSize: 10, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.2em" }}>
        {overline}
      </span>
    </div>
    <div style={{ fontSize: 24, fontWeight: 800, color: B.colors.text.dark, lineHeight: 1.2, marginBottom: description ? 8 : 0 }}>
      {title}
    </div>
    {description ? (
      <div style={{ fontSize: 13, color: B.colors.text.muted, lineHeight: 1.5 }}>{description}</div>
    ) : null}
  </div>
);

const KpiBlock = ({ label, value, unit, accent }: { label: string; value: string; unit?: string; accent: string }) => (
  <div
    style={{
      flex: 1,
      background: B.colors.white,
      border: `1px solid ${B.colors.border}`,
      borderRadius: 14,
      padding: "18px 14px",
      borderTop: `4px solid ${accent}`,
      boxShadow: "0 2px 8px rgba(0,34,68,0.04)",
    }}
  >
    <div style={{ fontSize: 9, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 8 }}>
      {label}
    </div>
    <div style={{ fontSize: 28, fontWeight: 800, color: accent, lineHeight: 1, marginBottom: unit ? 4 : 0 }}>
      {value}
    </div>
    {unit ? <div style={{ fontSize: 10, color: B.colors.text.light, marginTop: 2 }}>{unit}</div> : null}
  </div>
);

const MetaCard = ({ label, value }: { label: string; value: string }) => (
  <div style={{ background: B.colors.surface, border: `1px solid ${B.colors.border}`, borderRadius: 10, padding: "11px 13px" }}>
    <div style={{ fontSize: 9, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.16em", marginBottom: 5 }}>
      {label}
    </div>
    <div style={{ fontSize: 13, fontWeight: 600, color: B.colors.text.dark, lineHeight: 1.3 }}>{value}</div>
  </div>
);

// ─── Metric groups for data table pages ───────────────────────────────────

type MetricGroup = { label: string; keys: PlayerPerformanceMetricKey[] };

const METRIC_GROUPS: MetricGroup[] = [
  { label: "Speed", keys: ["itSpeed5m", "itSpeed30m", "repeatedSprintBest", "repeatedSprintWorst", "fatigueIndexPercent"] },
  { label: "Jump / Power", keys: ["jumpCmj", "jumpSsi"] },
  { label: "Fitness & Body", keys: ["aerobic30_15", "bodyFatPercent", "leanMassKg"] },
  { label: "GPS", keys: ["gpsTotalDistanceKm", "hsrDistanceM", "peakSpeedKmh"] },
  { label: "Scores", keys: ["scoreTechnical", "scorePhysical", "scoreOverall"] },
];

const PlayerDataTable = ({
  payload,
  group,
}: {
  payload: PlayerTestingPerformancePayload;
  group: MetricGroup;
}) => {
  const metrics = group.keys
    .map((k) => payload.metrics.find((m) => m.key === k))
    .filter(Boolean) as PlayerTestingPerformancePayload["metrics"];

  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: B.colors.primary,
          textTransform: "uppercase",
          letterSpacing: "0.16em",
          marginBottom: 8,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div style={{ width: 3, height: 12, borderRadius: 2, background: B.colors.primary }} />
        {group.label}
      </div>
      <div style={{ border: `1px solid ${B.colors.border}`, borderRadius: 12, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10 }}>
          <thead>
            <tr style={{ background: "#071b3a" }}>
              <th style={{ padding: "7px 10px", textAlign: "left", color: "rgba(255,255,255,0.7)", fontWeight: 700, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", width: 22 }}>#</th>
              <th style={{ padding: "7px 10px", textAlign: "left", color: "rgba(255,255,255,0.7)", fontWeight: 700, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", minWidth: 120 }}>Player</th>
              <th style={{ padding: "7px 8px", textAlign: "center", color: "rgba(255,255,255,0.7)", fontWeight: 700, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", width: 48 }}>Pos.</th>
              {metrics.map((m) => (
                <th key={m.key} style={{ padding: "7px 8px", textAlign: "center", color: "rgba(255,255,255,0.7)", fontWeight: 700, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  {m.label}
                  <div style={{ fontSize: 8, color: "rgba(255,255,255,0.4)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>{m.unit}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {payload.rows.map((row, i) => (
              <tr key={row.memberId} style={{ background: i % 2 === 0 ? B.colors.white : "#f9fbff" }}>
                <td style={{ padding: "6px 10px", borderTop: `1px solid ${B.colors.border}`, color: B.colors.text.muted, fontSize: 10, textAlign: "center" }}>{i + 1}</td>
                <td style={{ padding: "6px 10px", borderTop: `1px solid ${B.colors.border}`, color: B.colors.text.dark, fontWeight: 600, fontSize: 11 }}>{row.playerName}</td>
                <td style={{ padding: "6px 8px", borderTop: `1px solid ${B.colors.border}`, color: B.colors.text.muted, fontSize: 10, textAlign: "center" }}>{row.position || "—"}</td>
                {metrics.map((m) => (
                  <td
                    key={`${row.memberId}-${m.key}`}
                    style={{
                      padding: "6px 8px",
                      borderTop: `1px solid ${B.colors.border}`,
                      textAlign: "center",
                      fontSize: 11,
                      fontWeight: row.values[m.key] !== null ? 600 : 400,
                      color: row.values[m.key] !== null ? B.colors.text.body : B.colors.text.light,
                    }}
                  >
                    {fmt(row.values[m.key])}
                  </td>
                ))}
              </tr>
            ))}
            {/* Target row */}
            <tr style={{ background: "#eef4ff" }}>
              <td colSpan={3} style={{ padding: "6px 10px", borderTop: `1px solid #d8e8f7`, fontSize: 9, fontWeight: 700, color: "#334b70", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                Target
              </td>
              {metrics.map((m) => (
                <td
                  key={`target-${m.key}`}
                  style={{ padding: "6px 8px", borderTop: `1px solid #d8e8f7`, textAlign: "center", fontSize: 10, fontWeight: 700, color: "#334b70" }}
                >
                  {payload.targets[m.key] ?? "—"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Page 1: Cover ─────────────────────────────────────────────────────────

const CoverPage = ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt,
}: {
  report: PlayerTestingPerformanceReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
}) => {
  const { payload } = report;
  const formattedMonth = formatMonth(payload.metadata.month);
  const avgTech = avg(payload.rows.map((r) => r.values.scoreTechnical));
  const avgPhys = avg(payload.rows.map((r) => r.values.scorePhysical));
  const avgOverall = avg(payload.rows.map((r) => r.values.scoreOverall));

  const kpis = [
    { label: "Players", value: String(payload.rows.length), unit: "total", accent: B.colors.primary },
    { label: "Avg. Technical", value: fmt(avgTech), unit: "/ 10", accent: "#4f7cff" },
    { label: "Avg. Physical", value: fmt(avgPhys), unit: "/ 10", accent: "#7c3aed" },
    { label: "Avg. Overall", value: fmt(avgOverall), unit: "/ 10", accent: "#10b981" },
    { label: "Metrics", value: String(payload.metrics.length), unit: "tracked", accent: B.colors.secondary },
  ];

  return (
    <div
      data-pdf-page="player-testing-cover"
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
      {/* Decorative shapes */}
      <div style={{ position: "absolute", right: -80, top: 40, width: 520, height: 520, borderRadius: "50%", background: "rgba(0,51,141,0.18)", zIndex: 0 }} />
      <div style={{ position: "absolute", right: 60, bottom: 280, width: 300, height: 300, borderRadius: "50%", background: "rgba(218,26,46,0.06)", zIndex: 0 }} />
      <div style={{ position: "absolute", left: -80, bottom: 160, width: 340, height: 340, borderRadius: "50%", background: "rgba(0,51,141,0.1)", zIndex: 0 }} />
      {/* Left red bar */}
      <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: 6, background: B.colors.secondary, zIndex: 2 }} />
      {/* Bottom red bar */}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 6, background: B.colors.secondary, zIndex: 2 }} />

      <div style={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", paddingLeft: B.page.paddingX + 6, paddingRight: B.page.paddingX, paddingTop: 52, paddingBottom: 0, boxSizing: "border-box" }}>
        {/* Logo row */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img src={logoSrc} alt="Logo" style={{ height: 52, width: "auto", objectFit: "contain" }} crossOrigin="anonymous" />
          <div style={{ width: 1, height: 40, background: "rgba(255,255,255,0.15)" }} />
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: B.colors.secondary, textTransform: "uppercase", letterSpacing: "0.22em" }}>
              Sports Performance
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 3 }}>Analytics & Reporting Platform</div>
          </div>
        </div>

        <div style={{ height: 1, background: "rgba(255,255,255,0.1)", marginTop: 28, marginBottom: 28 }} />

        {/* Badge */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(218,26,46,0.12)", border: "1px solid rgba(218,26,46,0.25)", borderRadius: 20, padding: "5px 14px", marginBottom: 18, alignSelf: "flex-start" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: B.colors.secondary }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: "0.18em" }}>
            {REPORT_TYPE_LABEL}
          </span>
        </div>

        {/* Title */}
        <div style={{ fontSize: 42, fontWeight: 800, color: B.colors.white, lineHeight: 1.1, marginBottom: 14, maxWidth: 820 }}>
          {report.title}
        </div>

        {/* Subtitle */}
        <div style={{ fontSize: 16, color: "rgba(255,255,255,0.5)", marginBottom: 28 }}>
          {formattedMonth}
          {payload.metadata.season ? ` · Season ${payload.metadata.season}` : ""}
        </div>

        <div style={{ height: 1, background: "rgba(255,255,255,0.1)", marginBottom: 24 }} />

        {/* Target + Coach */}
        <div style={{ display: "flex", gap: 0, marginBottom: 36 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "rgba(255,255,255,0.32)", textTransform: "uppercase", letterSpacing: "0.2em", marginBottom: 8 }}>Group</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: B.colors.white, lineHeight: 1.2 }}>{payload.metadata.groupName || report.targetName}</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>{report.targetType}</div>
          </div>
          {payload.metadata.coach ? (
            <div style={{ flex: 1, paddingLeft: 36, borderLeft: "1px solid rgba(255,255,255,0.1)" }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: "rgba(255,255,255,0.32)", textTransform: "uppercase", letterSpacing: "0.2em", marginBottom: 8 }}>Head Coach</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: B.colors.white, lineHeight: 1.2 }}>{payload.metadata.coach}</div>
            </div>
          ) : null}
        </div>

        {/* KPIs */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: "rgba(255,255,255,0.28)", textTransform: "uppercase", letterSpacing: "0.22em", marginBottom: 12 }}>Key Performance Indicators</div>
          <div style={{ display: "flex", gap: 10 }}>
            {kpis.map((item) => (
              <div key={item.label} style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 12, padding: "16px 12px", borderTop: `3px solid ${item.accent}` }}>
                <div style={{ fontSize: 9, fontWeight: 600, color: "rgba(255,255,255,0.32)", textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 10 }}>{item.label}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: B.colors.white, lineHeight: 1, marginBottom: 6 }}>{item.value}</div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.28)" }}>{item.unit}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        {payload.metadata.notes ? (
          <div style={{ marginBottom: 24, padding: "16px 18px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "rgba(255,255,255,0.28)", textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 8 }}>Notes</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{payload.metadata.notes}</div>
          </div>
        ) : null}

        <div style={{ flex: 1 }} />
        <div style={{ height: 1, background: "rgba(255,255,255,0.1)", marginBottom: 20 }} />

        {/* Bottom metadata */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 22 }}>
          {[
            { label: "Period", value: formattedMonth },
            { label: "Created by", value: createdByName },
            { label: "Updated by", value: updatedByName },
            { label: "Generated", value: formatDateShort(generatedAt) },
          ].map((item) => (
            <div key={item.label} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "12px 14px" }}>
              <div style={{ fontSize: 8, fontWeight: 700, color: "rgba(255,255,255,0.28)", textTransform: "uppercase", letterSpacing: "0.2em", marginBottom: 7 }}>{item.label}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.78)" }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Page 2: Executive Summary ─────────────────────────────────────────────

const ExecutiveSummaryPage = ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt,
}: {
  report: PlayerTestingPerformanceReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
}) => {
  const { payload } = report;
  const avgTech = avg(payload.rows.map((r) => r.values.scoreTechnical));
  const avgPhys = avg(payload.rows.map((r) => r.values.scorePhysical));
  const avgOverall = avg(payload.rows.map((r) => r.values.scoreOverall));
  const avgCmj = avg(payload.rows.map((r) => r.values.jumpCmj));
  const avgAerobic = avg(payload.rows.map((r) => r.values.aerobic30_15));

  const kpis = [
    { label: "Avg. Technical", value: fmt(avgTech), unit: "/ 10", accent: "#4f7cff" },
    { label: "Avg. Physical", value: fmt(avgPhys), unit: "/ 10", accent: "#7c3aed" },
    { label: "Avg. Overall", value: fmt(avgOverall), unit: "/ 10", accent: "#10b981" },
    { label: "Avg. CMJ", value: fmt(avgCmj), unit: "cm", accent: "#0ea5e9" },
    { label: "Avg. Aerobic", value: fmt(avgAerobic), unit: "km/h", accent: "#f59e0b" },
  ];

  const metaItems = [
    { label: "Report Type", value: REPORT_TYPE_LABEL },
    { label: "Period", value: formatMonth(payload.metadata.month) },
    { label: "Season", value: payload.metadata.season || "—" },
    { label: "Coach", value: payload.metadata.coach || "—" },
    { label: "Group", value: payload.metadata.groupName || report.targetName },
    { label: "Players", value: String(payload.rows.length) },
    { label: "Created by", value: createdByName },
    { label: "Updated by", value: updatedByName },
  ];

  // Score distribution — how many players per score band
  const scoreBands = [
    { label: "< 6", count: payload.rows.filter((r) => r.values.scoreOverall !== null && r.values.scoreOverall < 6).length, accent: "#e11d48" },
    { label: "6–7.9", count: payload.rows.filter((r) => r.values.scoreOverall !== null && r.values.scoreOverall >= 6 && r.values.scoreOverall < 8).length, accent: "#f59e0b" },
    { label: "8–9.9", count: payload.rows.filter((r) => r.values.scoreOverall !== null && r.values.scoreOverall >= 8 && r.values.scoreOverall < 10).length, accent: "#10b981" },
    { label: "10", count: payload.rows.filter((r) => r.values.scoreOverall === 10).length, accent: B.colors.primary },
  ];

  return (
    <InnerPage
      pageId="player-testing-summary"
      pageLabel="Executive Summary"
      pageNumber={2}
      logoSrc={logoSrc}
      reportTitle={report.title}
      generatedAt={generatedAt}
      accentColor={B.colors.primary}
    >
      <SectionHeading
        overline="Performance Report"
        title="Executive Summary"
        description={`${REPORT_TYPE_LABEL} · ${formatMonth(payload.metadata.month)}`}
      />

      <div style={{ display: "flex", gap: 10, marginBottom: 26 }}>
        {kpis.map((item) => <KpiBlock key={item.label} {...item} />)}
      </div>

      <div style={{ height: 1, background: B.colors.border, marginBottom: 20 }} />

      <div style={{ fontSize: 10, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 11 }}>Report Details</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 26 }}>
        {metaItems.map((item) => <MetaCard key={item.label} {...item} />)}
      </div>

      <div style={{ height: 1, background: B.colors.border, marginBottom: 20 }} />

      <div style={{ fontSize: 10, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 14 }}>Overall Score Distribution</div>
      <div style={{ display: "flex", gap: 10, marginBottom: 22 }}>
        {scoreBands.map((b) => (
          <div key={b.label} style={{ flex: 1, background: B.colors.surface, border: `1px solid ${B.colors.border}`, borderRadius: 12, padding: "14px 14px", borderLeft: `4px solid ${b.accent}` }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 8 }}>Score {b.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: b.accent, lineHeight: 1, marginBottom: 4 }}>{b.count}</div>
            <div style={{ fontSize: 10, color: B.colors.text.light }}>players</div>
          </div>
        ))}
      </div>

      {payload.metadata.notes ? (
        <>
          <div style={{ height: 1, background: B.colors.border, marginBottom: 20 }} />
          <div style={{ fontSize: 10, fontWeight: 700, color: B.colors.text.light, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 10 }}>Notes</div>
          <div style={{ background: B.colors.surface, border: `1px solid ${B.colors.border}`, borderRadius: 12, padding: "16px 18px" }}>
            <p style={{ fontSize: 13, color: B.colors.text.body, lineHeight: 1.65, whiteSpace: "pre-wrap", margin: 0 }}>{payload.metadata.notes}</p>
          </div>
        </>
      ) : null}
    </InnerPage>
  );
};

// ─── Page 3 & 4: Data Tables ───────────────────────────────────────────────

const DataPage1 = ({
  report,
  logoSrc,
  generatedAt,
}: {
  report: PlayerTestingPerformanceReport;
  logoSrc: string;
  generatedAt: string;
}) => (
  <InnerPage
    pageId="player-testing-data-1"
    pageLabel="Performance Data"
    pageNumber={3}
    logoSrc={logoSrc}
    reportTitle={report.title}
    generatedAt={generatedAt}
    accentColor={B.colors.secondary}
  >
    <SectionHeading
      overline="Section 1"
      title="Speed & Power Data"
      description="Sprint times, jump height and repeated sprint performance per player."
      accentColor={B.colors.secondary}
    />
    {[METRIC_GROUPS[0]!, METRIC_GROUPS[1]!, METRIC_GROUPS[2]!].map((group) => (
      <PlayerDataTable key={group.label} payload={report.payload} group={group} />
    ))}
  </InnerPage>
);

const DataPage2 = ({
  report,
  logoSrc,
  generatedAt,
}: {
  report: PlayerTestingPerformanceReport;
  logoSrc: string;
  generatedAt: string;
}) => (
  <InnerPage
    pageId="player-testing-data-2"
    pageLabel="GPS & Scores"
    pageNumber={4}
    logoSrc={logoSrc}
    reportTitle={report.title}
    generatedAt={generatedAt}
    accentColor={B.colors.primary}
  >
    <SectionHeading
      overline="Section 2"
      title="GPS & Scores"
      description="GPS tracking metrics and technical/physical/overall scores per player."
    />
    {[METRIC_GROUPS[3]!, METRIC_GROUPS[4]!].map((group) => (
      <PlayerDataTable key={group.label} payload={report.payload} group={group} />
    ))}
  </InnerPage>
);

// ─── Root document ─────────────────────────────────────────────────────────

type Props = {
  report: PlayerTestingPerformanceReport;
  logoSrc: string;
  createdByName: string;
  updatedByName: string;
  generatedAt: string;
};

/**
 * Root document for the Player Testing & Performance PDF export.
 *
 * Pages:
 *   1 — Cover
 *   2 — Executive Summary
 *   3 — Speed & Power data tables
 *   4 — GPS & Scores data tables
 */
export const PdfPlayerTestingDocument = ({
  report,
  logoSrc,
  createdByName,
  updatedByName,
  generatedAt,
}: Props) => (
  <div style={{ background: "#e8ecf3" }}>
    <CoverPage report={report} logoSrc={logoSrc} createdByName={createdByName} updatedByName={updatedByName} generatedAt={generatedAt} />
    <ExecutiveSummaryPage report={report} logoSrc={logoSrc} createdByName={createdByName} updatedByName={updatedByName} generatedAt={generatedAt} />
    <DataPage1 report={report} logoSrc={logoSrc} generatedAt={generatedAt} />
    <DataPage2 report={report} logoSrc={logoSrc} generatedAt={generatedAt} />
  </div>
);
