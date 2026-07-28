import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  XAxis,
  YAxis,
} from "recharts";
import { getPhysicalChartData } from "@/features/reports/mesocycle-chart-helpers";
import { PDF_BRAND } from "../branding";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

const W = 860;
const H = 360;
const { axis, legend, colors } = PDF_BRAND;

type Props = { payload: MesocycleMonthlyPlanPayload };

export const PdfPhysicalChart = ({ payload }: Props) => {
  const data = getPhysicalChartData(payload);
  const hasData = data.some(
    (d) =>
      d.aerobic !== null ||
      d.strength !== null ||
      d.saq !== null ||
      d.recovery !== null,
  );

  if (!hasData) {
    return (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: colors.surface,
          borderRadius: 12,
          border: `1px solid ${colors.border}`,
        }}
      >
        <span style={{ fontSize: 13, color: colors.text.light }}>
          No physical workload data recorded
        </span>
      </div>
    );
  }

  return (
    <BarChart
      data={data}
      width={W}
      height={H}
      barCategoryGap="28%"
      margin={{ top: 8, right: 32, bottom: 8, left: 0 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e9f5" vertical={false} />
      <XAxis
        dataKey="week"
        tick={{ fontSize: axis.fontSize, fill: axis.fill }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        tick={{ fontSize: axis.fontSize, fill: axis.fill }}
        axisLine={false}
        tickLine={false}
        allowDecimals={false}
        width={32}
      />
      <Legend wrapperStyle={{ fontSize: legend.fontSize, paddingTop: 16 }} />
      <Bar
        dataKey="aerobic"
        name="Aerobic"
        fill={colors.chart.aerobic}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
      <Bar
        dataKey="strength"
        name="Strength & Gym"
        fill={colors.chart.strength}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
      <Bar
        dataKey="saq"
        name="SAQ / Speed"
        fill={colors.chart.saq}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
      <Bar
        dataKey="recovery"
        name="Recovery"
        fill={colors.chart.recovery}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
    </BarChart>
  );
};
