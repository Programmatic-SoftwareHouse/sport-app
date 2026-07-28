import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getLoadChartData } from "@/features/reports/mesocycle-chart-helpers";
import { EmptyChartState } from "@/components/reports/charts/empty-chart-state";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

const TOOLTIP_STYLE = {
  contentStyle: {
    borderRadius: "10px",
    border: "1px solid #e2e9f5",
    fontSize: "12px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
  },
  cursor: { fill: "rgba(79,124,255,0.04)" },
};

const AXIS_TICK = { fontSize: 10, fill: "#8898b8" };

type WeeklyLoadChartProps = {
  payload: MesocycleMonthlyPlanPayload;
};

export const WeeklyLoadChart = ({ payload }: WeeklyLoadChartProps) => {
  const data = getLoadChartData(payload);
  const hasVolume = data.some((d) => d.volume !== null);
  const hasIntensity = data.some((d) => d.intensity !== null);

  if (!hasVolume && !hasIntensity) {
    return <EmptyChartState />;
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <ComposedChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis
          yAxisId="left"
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          width={36}
          label={{ value: "min", angle: -90, position: "insideLeft", offset: 12, style: { fontSize: 9, fill: "#8898b8" } }}
        />
        {hasIntensity ? (
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            width={32}
            domain={[0, 100]}
            tickFormatter={(v: number) => `${v}%`}
          />
        ) : null}
        <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
        {hasVolume ? (
          <Bar
            yAxisId="left"
            dataKey="volume"
            name="Volume (min)"
            fill="#4f7cff"
            radius={[4, 4, 0, 0]}
            barSize={20}
          />
        ) : null}
        {hasIntensity ? (
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="intensity"
            name="High Intensity %"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={{ r: 4, fill: "#f59e0b", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        ) : null}
      </ComposedChart>
    </ResponsiveContainer>
  );
};
