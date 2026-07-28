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
import { getWellnessChartData } from "@/features/reports/mesocycle-chart-helpers";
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

type WellnessTrendChartProps = {
  payload: MesocycleMonthlyPlanPayload;
};

export const WellnessTrendChart = ({ payload }: WellnessTrendChartProps) => {
  const data = getWellnessChartData(payload);
  const hasRpe = data.some((d) => d.rpe !== null);
  const hasIceBath = data.some((d) => d.iceBath !== null);

  if (!hasRpe && !hasIceBath) {
    return <EmptyChartState />;
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <ComposedChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis
          yAxisId="left"
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
          width={28}
        />
        {hasRpe ? (
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={28}
          />
        ) : null}
        <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
        {hasIceBath ? (
          <Bar
            yAxisId="left"
            dataKey="iceBath"
            name="Ice Bath Sessions"
            fill="#38bdf8"
            radius={[4, 4, 0, 0]}
            barSize={20}
          />
        ) : null}
        {hasRpe ? (
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="rpe"
            name="RPE Target"
            stroke="#f43f5e"
            strokeWidth={2}
            dot={{ r: 4, fill: "#f43f5e", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        ) : null}
      </ComposedChart>
    </ResponsiveContainer>
  );
};
