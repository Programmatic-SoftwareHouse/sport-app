import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  XAxis,
  YAxis,
} from "recharts";
import {
  getTacticalChartData,
  getTechnicalChartData,
} from "@/features/reports/mesocycle-chart-helpers";
import { PDF_BRAND } from "../branding";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

const CHART_H = 290;
const CHART_W = 416;
const { axis, legend, colors } = PDF_BRAND;

type Props = { payload: MesocycleMonthlyPlanPayload };

const EmptyPanel = ({ label }: { label: string }) => (
  <div
    style={{
      width: CHART_W,
      height: CHART_H,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: colors.surface,
      borderRadius: 12,
      border: `1px solid ${colors.border}`,
    }}
  >
    <span style={{ fontSize: 12, color: colors.text.light }}>{label}</span>
  </div>
);

export const PdfTechnicalChart = ({ payload }: Props) => {
  const data = getTechnicalChartData(payload);
  const hasData = data.some(
    (d) =>
      d.ballWork !== null ||
      d.drills !== null ||
      d.setPieces !== null ||
      d.video !== null,
  );

  if (!hasData) return <EmptyPanel label="No technical data recorded" />;

  return (
    <BarChart
      data={data}
      width={CHART_W}
      height={CHART_H}
      barCategoryGap="30%"
      margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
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
        width={28}
      />
      <Legend wrapperStyle={{ fontSize: legend.fontSize, paddingTop: 8 }} />
      <Bar
        dataKey="ballWork"
        name="Ball Work (min)"
        fill={colors.chart.ballWork}
        radius={[4, 4, 0, 0]}
        barSize={10}
        isAnimationActive={false}
      />
      <Bar
        dataKey="drills"
        name="1v1 / 2v2 Drills"
        fill={colors.chart.drills}
        radius={[4, 4, 0, 0]}
        barSize={10}
        isAnimationActive={false}
      />
      <Bar
        dataKey="setPieces"
        name="Set Pieces"
        fill={colors.chart.setPieces}
        radius={[4, 4, 0, 0]}
        barSize={10}
        isAnimationActive={false}
      />
      <Bar
        dataKey="video"
        name="Video Analysis"
        fill={colors.chart.video}
        radius={[4, 4, 0, 0]}
        barSize={10}
        isAnimationActive={false}
      />
    </BarChart>
  );
};

export const PdfTacticalChart = ({ payload }: Props) => {
  const data = getTacticalChartData(payload);
  const hasData = data.some(
    (d) =>
      d.positional !== null || d.scenarios !== null || d.scrimmage !== null,
  );

  if (!hasData) return <EmptyPanel label="No tactical data recorded" />;

  return (
    <BarChart
      data={data}
      width={CHART_W}
      height={CHART_H}
      barCategoryGap="30%"
      margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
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
        width={28}
      />
      <Legend wrapperStyle={{ fontSize: legend.fontSize, paddingTop: 8 }} />
      <Bar
        dataKey="positional"
        name="Positional Play"
        fill={colors.chart.positional}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
      <Bar
        dataKey="scenarios"
        name="Game Scenarios"
        fill={colors.chart.scenarios}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
      <Bar
        dataKey="scrimmage"
        name="Match / Scrimmage"
        fill={colors.chart.scrimmage}
        radius={[4, 4, 0, 0]}
        barSize={14}
        isAnimationActive={false}
      />
    </BarChart>
  );
};
