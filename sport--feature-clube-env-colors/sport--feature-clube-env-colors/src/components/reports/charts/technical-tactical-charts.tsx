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
import { getTechnicalChartData, getTacticalChartData } from "@/features/reports/mesocycle-chart-helpers";
import { EmptyChartState } from "@/components/reports/charts/empty-chart-state";
import { Tabs } from "@/components/ui/tabs";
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

type TechnicalChartProps = {
  payload: MesocycleMonthlyPlanPayload;
};

const TechnicalChart = ({ payload }: TechnicalChartProps) => {
  const data = getTechnicalChartData(payload);
  const hasData = data.some(
    (d) => d.ballWork !== null || d.drills !== null || d.setPieces !== null || d.video !== null,
  );

  if (!hasData) return <EmptyChartState />;

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} barCategoryGap="30%" margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
        <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
        <Bar dataKey="ballWork" name="Ball Work (min)" fill="#4f7cff" radius={[3, 3, 0, 0]} barSize={10} />
        <Bar dataKey="drills" name="1v1 / 2v2 Drills" fill="#818cf8" radius={[3, 3, 0, 0]} barSize={10} />
        <Bar dataKey="setPieces" name="Set Pieces" fill="#f59e0b" radius={[3, 3, 0, 0]} barSize={10} />
        <Bar dataKey="video" name="Video Analysis (min)" fill="#38bdf8" radius={[3, 3, 0, 0]} barSize={10} />
      </BarChart>
    </ResponsiveContainer>
  );
};

type TacticalChartProps = {
  payload: MesocycleMonthlyPlanPayload;
};

const TacticalChart = ({ payload }: TacticalChartProps) => {
  const data = getTacticalChartData(payload);
  const hasData = data.some(
    (d) => d.positional !== null || d.scenarios !== null || d.scrimmage !== null,
  );

  if (!hasData) return <EmptyChartState />;

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} barCategoryGap="30%" margin={{ top: 4, right: 16, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#edf1fb" vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
        <Tooltip contentStyle={TOOLTIP_STYLE.contentStyle} cursor={TOOLTIP_STYLE.cursor} />
        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
        <Bar dataKey="positional" name="Positional Play" fill="#4f7cff" radius={[3, 3, 0, 0]} barSize={14} />
        <Bar dataKey="scenarios" name="Game Scenarios" fill="#818cf8" radius={[3, 3, 0, 0]} barSize={14} />
        <Bar dataKey="scrimmage" name="Match / Scrimmage" fill="#f59e0b" radius={[3, 3, 0, 0]} barSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
};

type TechnicalTacticalChartsProps = {
  payload: MesocycleMonthlyPlanPayload;
};

export const TechnicalTacticalCharts = ({ payload }: TechnicalTacticalChartsProps) => {
  return (
    <Tabs
      items={[
        {
          id: "technical",
          label: "Technical",
          content: <TechnicalChart payload={payload} />,
        },
        {
          id: "tactical",
          label: "Tactical",
          content: <TacticalChart payload={payload} />,
        },
      ]}
    />
  );
};
