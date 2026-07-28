import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { MesocycleRow, WeekKey, WeeklyValue } from "@/types/reports";

type MesocycleSectionTableProps = {
  title: string;
  rows: MesocycleRow[];
  weekLabels: Record<WeekKey, string>;
  onWeekLabelChange: (week: WeekKey, value: string) => void;
  onRowValueChange: (rowKey: string, week: WeekKey, value: WeeklyValue) => void;
};

const orderedWeeks: WeekKey[] = ["week1", "week2", "week3", "week4", "week5"];

export const MesocycleSectionTable = ({
  title,
  rows,
  weekLabels,
  onWeekLabelChange,
  onRowValueChange,
}: MesocycleSectionTableProps) => {
  return (
    <section className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
      <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">{title}</h3>
      <div className="overflow-x-auto rounded-xl border border-[#e8edf8]">
        <table className="min-w-[860px] w-full border-collapse">
          <thead>
            <tr className="bg-[#f6f9ff]">
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#6f7f9f]">Metric</th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#6f7f9f]">Note</th>
              {orderedWeeks.map((week) => (
                <th key={week} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#6f7f9f]">
                  <Input
                    className="h-8 text-xs"
                    value={weekLabels[week]}
                    onChange={(event) => onWeekLabelChange(week, event.target.value)}
                    aria-label={`${week} label`}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-[#edf1fb] align-top">
                <td className="px-3 py-3 text-sm font-medium text-[var(--color-tertiary)]">{row.label}</td>
                <td className="px-3 py-3 text-xs text-[#6f7f9f]">{row.metricNote}</td>
                {orderedWeeks.map((week) => (
                  <td key={`${row.key}-${week}`} className="px-3 py-3">
                    {row.inputKind === "boolean" ? (
                      <Checkbox
                        checked={Boolean(row.values[week])}
                        onChange={(event) => onRowValueChange(row.key, week, event.target.checked)}
                      />
                    ) : (
                      <Input
                        type={row.inputKind === "number" ? "number" : "text"}
                        value={row.values[week] === null ? "" : String(row.values[week])}
                        onChange={(event) => {
                          const rawValue = event.target.value;
                          const value = row.inputKind === "number" ? (rawValue === "" ? null : Number(rawValue)) : rawValue;
                          onRowValueChange(row.key, week, value);
                        }}
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
