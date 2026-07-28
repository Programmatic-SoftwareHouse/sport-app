import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import { getLoadChartData } from "@/features/reports/mesocycle-chart-helpers";
import { PDF_BRAND } from "../branding";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

const W = 860;
const H = 380;
const { axis, legend, colors } = PDF_BRAND;

type Props = { payload: MesocycleMonthlyPlanPayload };

export const PdfWeeklyLoadChart = ({ payload }: Props) => {
  const data = getLoadChartData(payload);
  const hasVolume = data.some((d) => d.volume !== null);
  const hasIntensity = data.some((d) => d.intensity !== null);

  if (!hasVolume && !hasIntensity) {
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
          No training load data recorded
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
        width={44}
        label={{
          value: "min",
          angle: -90,
          position: "insideLeft",
          offset: 14,
          style: { fontSize: 10, fill: axis.fill },
        }}
      />
      {hasIntensity ? (
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fontSize: axis.fontSize, fill: axis.fill }}
          axisLine={false}
          tickLine={false}
          width={44}
          domain={[0, 100]}
          tickFormatter={(v: number) => `${v}%`}
        />
      ) : null}
      <Legend wrapperStyle={{ fontSize: legend.fontSize, paddingTop: 16 }} />
      {hasVolume ? (
        <Bar
          yAxisId="left"
          dataKey="volume"
          name="Volume (min)"
          fill={colors.chart.volume}
          radius={[5, 5, 0, 0]}
          barSize={28}
          isAnimationActive={false}
        />
      ) : null}
      {hasIntensity ? (
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="intensity"
          name="High Intensity %"
          stroke={colors.chart.intensity}
          strokeWidth={2.5}
          dot={{ r: 5, fill: colors.chart.intensity, strokeWidth: 0 }}
          isAnimationActive={false}
        />
      ) : null}
    </ComposedChart>
  );
};
