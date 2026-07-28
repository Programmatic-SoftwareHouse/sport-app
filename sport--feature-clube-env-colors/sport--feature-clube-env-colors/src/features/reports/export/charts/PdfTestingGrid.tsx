import { getTestingSummaryData } from "@/features/reports/mesocycle-chart-helpers";
import { PDF_BRAND } from "../branding";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

const { colors, font } = PDF_BRAND;

type Props = { payload: MesocycleMonthlyPlanPayload };

const CheckBadge = () => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 26,
      height: 26,
      borderRadius: "50%",
      background: "#dcfce7",
    }}
  >
    <span style={{ fontSize: 13, color: "#059669", fontWeight: 700, lineHeight: 1 }}>
      ✓
    </span>
  </div>
);

const DashBadge = () => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 26,
      height: 26,
      borderRadius: "50%",
      background: colors.surface,
      border: `1px solid ${colors.border}`,
    }}
  >
    <span style={{ fontSize: 11, color: colors.muted, lineHeight: 1 }}>—</span>
  </div>
);

export const PdfTestingGrid = ({ payload }: Props) => {
  const { rows, activeWeeks } = getTestingSummaryData(payload);

  if (rows.length === 0) {
    return (
      <div
        style={{
          padding: 32,
          textAlign: "center",
          color: colors.text.light,
          fontSize: 13,
          background: colors.surface,
          borderRadius: 12,
          border: `1px solid ${colors.border}`,
        }}
      >
        No testing data available
      </div>
    );
  }

  return (
    <div style={{ fontFamily: font }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th
              style={{
                padding: "8px 12px 8px 0",
                textAlign: "left",
                fontSize: 10,
                fontWeight: 700,
                color: colors.text.light,
                textTransform: "uppercase",
                letterSpacing: "0.12em",
                borderBottom: `2px solid ${colors.border}`,
              }}
            >
              Assessment
            </th>
            {activeWeeks.map(({ key, label }) => (
              <th
                key={key}
                style={{
                  padding: "8px 16px",
                  textAlign: "center",
                  fontSize: 10,
                  fontWeight: 700,
                  color: colors.text.light,
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  borderBottom: `2px solid ${colors.border}`,
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.key}
              style={{ background: i % 2 === 0 ? colors.white : colors.surface }}
            >
              <td
                style={{
                  padding: "11px 12px 11px 0",
                  fontSize: 13,
                  color: colors.text.dark,
                  fontWeight: 500,
                  borderBottom: `1px solid ${colors.border}`,
                }}
              >
                {row.label}
              </td>
              {activeWeeks.map(({ key }) => {
                const done = row.weeks[key] === true;
                return (
                  <td
                    key={key}
                    style={{
                      padding: "11px 16px",
                      textAlign: "center",
                      borderBottom: `1px solid ${colors.border}`,
                    }}
                  >
                    {done ? <CheckBadge /> : <DashBadge />}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 16, display: "flex", gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CheckBadge />
          <span style={{ fontSize: 11, color: colors.text.muted }}>Completed</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <DashBadge />
          <span style={{ fontSize: 11, color: colors.text.muted }}>Not completed</span>
        </div>
      </div>
    </div>
  );
};
