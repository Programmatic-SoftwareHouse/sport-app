import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getPhysicalChartData } from "@/features/reports/mesocycle-chart-helpers";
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

type PhysicalWorkloadChartProps = {
  payload: MesocycleMonthlyPlanPayload;
};

export const PhysicalWorkloadChart = ({ payload }: PhysicalWorkloadChartProps) => {
  const data = getPhysicalChartData(payload);
  const hasData = data.some(
    (d) => d.aerobic !== null || d.strength !== null || d.saq !== null || d.recovery !== null,
  );

  if (!hasData) {
    return <EmptyChartState />;
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} barCategoryGap="30%" margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
          width={28}
        />
        <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
        <Bar dataKey="aerobic" name="Aerobic" fill="#4f7cff" radius={[3, 3, 0, 0]} barSize={10} />
        <Bar dataKey="strength" name="Strength" fill="#818cf8" radius={[3, 3, 0, 0]} barSize={10} />
        <Bar dataKey="saq" name="SAQ / Speed" fill="#f59e0b" radius={[3, 3, 0, 0]} barSize={10} />
        <Bar dataKey="recovery" name="Recovery" fill="#10b981" radius={[3, 3, 0, 0]} barSize={10} />
      </BarChart>
    </ResponsiveContainer>
  );
};
