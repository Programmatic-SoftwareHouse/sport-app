import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import { getWellnessChartData } from "@/features/reports/mesocycle-chart-helpers";
import { PDF_BRAND } from "../branding";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

const W = 860;
const H = 300;
const { axis, legend, colors } = PDF_BRAND;

type Props = { payload: MesocycleMonthlyPlanPayload };

export const PdfWellnessChart = ({ payload }: Props) => {
  const data = getWellnessChartData(payload);
  const hasRpe = data.some((d) => d.rpe !== null);
  const hasIceBath = data.some((d) => d.iceBath !== null);

  if (!hasRpe && !hasIceBath) {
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
          No wellness data recorded
        </span>
      </div>
    );
  }

  return (
    <ComposedChart
      data={data}
      width={W}
      height={H}
      margin={{ top: 8, right: 44, bottom: 8, left: 0 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e9f5" vertical={false} />
      <XAxis
        dataKey="week"
        tick={{ fontSize: axis.fontSize, fill: axis.fill }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        yAxisId="left"
        tick={{ fontSize: axis.fontSize, fill: axis.fill }}
        axisLine={false}
        tickLine={false}
        allowDecimals={false}
        width={32}
      />
      {hasRpe ? (
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fontSize: axis.fontSize, fill: axis.fill }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
          width={32}
        />
      ) : null}
      <Legend wrapperStyle={{ fontSize: legend.fontSize, paddingTop: 12 }} />
      {hasIceBath ? (
        <Bar
          yAxisId="left"
          dataKey="iceBath"
          name="Ice Bath Sessions"
          fill={colors.chart.iceBath}
          radius={[5, 5, 0, 0]}
          barSize={24}
          isAnimationActive={false}
        />
      ) : null}
      {hasRpe ? (
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="rpe"
          name="RPE Target"
          stroke={colors.chart.rpe}
          strokeWidth={2.5}
          dot={{ r: 5, fill: colors.chart.rpe, strokeWidth: 0 }}
          isAnimationActive={false}
        />
      ) : null}
    </ComposedChart>
  );
};
