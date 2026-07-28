import { Fragment } from "react";
import { CheckCircle, MinusCircle } from "lucide-react";
import { getTestingSummaryData } from "@/features/reports/mesocycle-chart-helpers";
import { EmptyChartState } from "@/components/reports/charts/empty-chart-state";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

type TestingTimelineSummaryProps = {
  payload: MesocycleMonthlyPlanPayload;
};

export const TestingTimelineSummary = ({ payload }: TestingTimelineSummaryProps) => {
  const { rows, activeWeeks } = getTestingSummaryData(payload);

  if (rows.length === 0) {
    return <EmptyChartState message="No testing data available." />;
  }

  const anyTrue = rows.some((row) =>
    activeWeeks.some(({ key }) => row.weeks[key] === true),
  );

  if (!anyTrue) {
    return (
      <div className="space-y-1">
        <div className="grid grid-cols-[1fr_repeat(5,auto)] gap-x-2 gap-y-0 overflow-x-auto">
          <div className="py-2 text-xs font-semibold uppercase tracking-wide text-[#9aaac4]">Test</div>
          {activeWeeks.map(({ label }) => (
            <div
              key={label}
              className="whitespace-nowrap px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-[#9aaac4]"
            >
              {label}
            </div>
          ))}
          {rows.map((row) => (
            <Fragment key={row.key}>
              <div
                className="border-t border-[#edf1fb] py-2.5 text-sm text-[var(--color-tertiary)]"
              >
                {row.label}
              </div>
              {activeWeeks.map(({ key }) => (
                <div
                  key={`${row.key}-${key}`}
                  className="flex items-center justify-center border-t border-[#edf1fb] px-2 py-2.5"
                >
                  <MinusCircle size={16} className="text-[#cbd5e1]" />
                </div>
              ))}
            </Fragment>
          ))}
        </div>
        <p className="pt-1 text-xs text-[#8da0c3]">No tests marked as completed yet.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="py-2 pr-4 text-left text-xs font-semibold uppercase tracking-wide text-[#9aaac4]">
              Test
            </th>
            {activeWeeks.map(({ key, label }) => (
              <th
                key={key}
                className="whitespace-nowrap px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-[#9aaac4]"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-[#edf1fb]">
              <td className="py-2.5 pr-4 text-sm text-[var(--color-tertiary)]">{row.label}</td>
              {activeWeeks.map(({ key }) => {
                const done = row.weeks[key] === true;
                return (
                  <td key={key} className="px-3 py-2.5 text-center">
                    {done ? (
                      <CheckCircle size={17} className="mx-auto text-[#10b981]" />
                    ) : (
                      <MinusCircle size={17} className="mx-auto text-[#cbd5e1]" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <CheckCircle size={13} className="text-[#10b981]" />
          <span className="text-xs text-[#8da0c3]">Completed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <MinusCircle size={13} className="text-[#cbd5e1]" />
          <span className="text-xs text-[#8da0c3]">Not completed</span>
        </div>
      </div>
    </div>
  );
};
