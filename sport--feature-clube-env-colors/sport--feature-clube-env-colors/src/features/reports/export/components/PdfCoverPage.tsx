import { PDF_BRAND } from "../branding";
import { formatDateShort } from "../export-helpers";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;
const PX = B.page.paddingX;

type Props = { model: PdfExportModel };

export const PdfCoverPage = ({ model }: Props) => {
  const {
    report,
    logoSrc,
    createdByName,
    updatedByName,
    generatedAt,
    kpis,
    activeWeeks,
    reportTypeLabel,
    formattedMonth,
  } = model;

  const targetTypeLabel =
    report.targetType.charAt(0).toUpperCase() + report.targetType.slice(1);

  const kpiItems = [
    {
      label: "Avg Volume",
      value: kpis.avgTotalVolume !== null ? String(kpis.avgTotalVolume) : "—",
      unit: "min / wk",
      accent: B.colors.primary,
    },
    {
      label: "Avg Intensity",
      value:
        kpis.avgHighIntensity !== null ? `${kpis.avgHighIntensity}%` : "—",
      unit: "high intensity",
      accent: B.colors.secondary,
    },
    {
      label: "Aerobic",
      value:
        kpis.totalAerobicSessions !== null
          ? String(kpis.totalAerobicSessions)
          : "—",
      unit: "sessions total",
      accent: "#1d7ad4",
    },
    {
      label: "Strength",
      value:
        kpis.totalStrengthSessions !== null
          ? String(kpis.totalStrengthSessions)
          : "—",
      unit: "sessions total",
      accent: "#7c3aed",
    },
    {
      label: "Recovery",
      value:
        kpis.totalRecoverySessions !== null
          ? String(kpis.totalRecoverySessions)
          : "—",
      unit: "sessions total",
      accent: "#059669",
    },
  ];

  return (
    <div
      data-pdf-page="cover"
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
          paddingLeft: PX + 6,
          paddingRight: PX,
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
          <div
            style={{
              width: 1,
              height: 40,
              background: "rgba(255,255,255,0.15)",
            }}
          />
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
            <div
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.45)",
                marginTop: 3,
              }}
            >
              Analytics & Reporting Platform
            </div>
          </div>
        </div>

        {/* Separator */}
        <div
          style={{
            height: 1,
            background: "rgba(255,255,255,0.1)",
            marginTop: 28,
            marginBottom: 28,
          }}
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
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: B.colors.secondary,
            }}
          />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "rgba(255,255,255,0.75)",
              textTransform: "uppercase",
              letterSpacing: "0.18em",
            }}
          >
            {reportTypeLabel}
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

        {/* Month + Phase */}
        <div
          style={{
            fontSize: 16,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 28,
          }}
        >
          {formattedMonth}
          {report.payload.metadata.phase
            ? ` · ${report.payload.metadata.phase}`
            : ""}
        </div>

        {/* Separator */}
        <div
          style={{
            height: 1,
            background: "rgba(255,255,255,0.1)",
            marginBottom: 24,
          }}
        />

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
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: B.colors.white,
                lineHeight: 1.2,
              }}
            >
              {report.targetName}
            </div>
            <div
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.4)",
                marginTop: 4,
              }}
            >
              {targetTypeLabel}
            </div>
          </div>
          {report.payload.metadata.coach ? (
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
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color: B.colors.white,
                  lineHeight: 1.2,
                }}
              >
                {report.payload.metadata.coach}
              </div>
              {report.payload.metadata.groupName ? (
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(255,255,255,0.4)",
                    marginTop: 4,
                  }}
                >
                  {report.payload.metadata.groupName}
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
                <div
                  style={{
                    fontSize: 10,
                    color: "rgba(255,255,255,0.28)",
                  }}
                >
                  {item.unit}
                </div>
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
          <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
            {activeWeeks.map(({ key, label }, i) => (
              <div key={key} style={{ display: "flex", alignItems: "center" }}>
                <div
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    padding: "8px 16px",
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      color: "rgba(255,255,255,0.3)",
                      fontWeight: 600,
                      marginBottom: 3,
                      textTransform: "uppercase",
                      letterSpacing: "0.1em",
                    }}
                  >
                    Wk {i + 1}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(255,255,255,0.72)",
                      fontWeight: 600,
                    }}
                  >
                    {label}
                  </div>
                </div>
                {i < activeWeeks.length - 1 ? (
                  <div
                    style={{
                      fontSize: 14,
                      color: "rgba(255,255,255,0.18)",
                      padding: "0 10px",
                    }}
                  >
                    →
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        {/* Notes (if any) */}
        {report.payload.metadata.notes ? (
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
              {report.payload.metadata.notes}
            </div>
          </div>
        ) : null}

        {/* Spacer pushes metadata to bottom */}
        <div style={{ flex: 1 }} />

        {/* Separator before metadata */}
        <div
          style={{
            height: 1,
            background: "rgba(255,255,255,0.1)",
            marginBottom: 20,
          }}
        />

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
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "rgba(255,255,255,0.78)",
                }}
              >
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
