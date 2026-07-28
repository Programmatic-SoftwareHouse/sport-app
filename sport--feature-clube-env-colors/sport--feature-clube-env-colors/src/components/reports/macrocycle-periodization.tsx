import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type {
  MacrocyclePeriodizationPayload,
  MacrocyclePhaseCode,
  MacrocycleWeekKey,
  ReportRecord,
} from "@/types/reports";

const PHASE_ORDER: MacrocyclePhaseCode[] = ["ASS", "FOU", "INT", "PEA", "REL", "RST"];

const PHASE_THEME: Record<
  MacrocyclePhaseCode,
  {
    label: string;
    className: string;
  }
> = {
  ASS: { label: "Assessment", className: "bg-[#0b72cc] text-white" },
  FOU: { label: "Foundation", className: "bg-[#16a34a] text-white" },
  INT: { label: "Intensification", className: "bg-[#ea580c] text-white" },
  PEA: { label: "Peak/Taper", className: "bg-[#7c3aed] text-white" },
  REL: { label: "Reload", className: "bg-[#b91c1c] text-white" },
  RST: { label: "Rest", className: "bg-[#4b5563] text-white" },
};

const toWeekNumber = (week: string) => Number(week.replace("week", "")) || 0;

const sortWeekKeys = (weeks: Record<MacrocycleWeekKey, string>): MacrocycleWeekKey[] =>
  Object.keys(weeks).sort((a, b) => toWeekNumber(a) - toWeekNumber(b)) as MacrocycleWeekKey[];

const nextPhase = (value: MacrocyclePhaseCode): MacrocyclePhaseCode => {
  const index = PHASE_ORDER.indexOf(value);
  if (index === -1) return "ASS";
  return PHASE_ORDER[(index + 1) % PHASE_ORDER.length];
};

const parseNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

type MacrocycleTableProps = {
  payload: MacrocyclePeriodizationPayload;
  editable: boolean;
  onChangePayload?: (next: MacrocyclePeriodizationPayload) => void;
};

const MacrocycleTable = ({ payload, editable, onChangePayload }: MacrocycleTableProps) => {
  const orderedWeeks = sortWeekKeys(payload.weeks);

  const updateCell = (rowKey: string, week: MacrocycleWeekKey) => {
    if (!editable || !onChangePayload) return;
    onChangePayload({
      ...payload,
      rows: payload.rows.map((row) =>
        row.key === rowKey
          ? {
              ...row,
              values: {
                ...row.values,
                [week]: nextPhase(row.values[week]),
              },
            }
          : row,
      ),
    });
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#dde6f2] bg-white shadow-[0_10px_25px_rgba(9,30,66,0.06)]">
      <table className="w-full min-w-[1200px] border-collapse">
        <thead>
          <tr className="bg-[#071b3a] text-white">
            <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide">Group</th>
            <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide">Phase</th>
            {payload.monthBands.map((band) => (
              <th key={band.month} colSpan={band.weeks.length} className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide">
                {band.month}
              </th>
            ))}
          </tr>
          <tr className="bg-[#0f2b52] text-white">
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide">Name</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide">Cycle</th>
            {orderedWeeks.map((week) => (
              <th key={week} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide">
                {payload.weeks[week]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {payload.rows.map((row, rowIndex) => (
            <tr key={row.key} className={rowIndex % 2 === 0 ? "bg-white" : "bg-[#f9fbff]"}>
              <td className="border-t border-[#e6edf7] px-3 py-2 text-sm font-semibold text-[#0f2748]">{row.label}</td>
              <td className="border-t border-[#e6edf7] px-3 py-2 text-xs font-medium text-[#4f5f83]">
                {rowIndex === 0 ? payload.metadata.cycleLabel : payload.metadata.groupName || "—"}
              </td>
              {orderedWeeks.map((week) => (
                <td key={`${row.key}-${week}`} className="border-t border-[#e6edf7] px-2 py-2">
                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => updateCell(row.key, week)}
                    className={`w-full rounded-md px-2 py-1 text-center text-[11px] font-bold tracking-wide ${PHASE_THEME[row.values[week]].className} ${
                      editable ? "cursor-pointer hover:brightness-105" : "cursor-default"
                    }`}
                  >
                    {row.values[week]}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

type MacrocyclePeriodizationEditorProps = {
  title: string;
  payload: MacrocyclePeriodizationPayload;
  isSaving: boolean;
  onChangeTitle: (value: string) => void;
  onChangePayload: (next: MacrocyclePeriodizationPayload) => void;
  onSave: () => void;
};

export const MacrocyclePeriodizationEditor = ({
  title,
  payload,
  isSaving,
  onChangeTitle,
  onChangePayload,
  onSave,
}: MacrocyclePeriodizationEditorProps) => (
  <div className="space-y-5">
    <section className="rounded-2xl border border-[#d8e3f2] bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-tertiary)]">Macrocycle Header</h2>
          <p className="text-sm text-[#7689ad]">Use this template to match the periodization board style.</p>
        </div>
        <Button onClick={onSave} isLoading={isSaving}>
          Save report
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Title</label>
          <Input value={title} onChange={(event) => onChangeTitle(event.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Month *</label>
          <Input
            type="month"
            value={payload.metadata.month}
            onChange={(event) =>
              onChangePayload({
                ...payload,
                metadata: { ...payload.metadata, month: event.target.value },
              })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Coach</label>
          <Input
            value={payload.metadata.coach}
            onChange={(event) =>
              onChangePayload({
                ...payload,
                metadata: { ...payload.metadata, coach: event.target.value },
              })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Cycle label</label>
          <Input
            value={payload.metadata.cycleLabel}
            onChange={(event) =>
              onChangePayload({
                ...payload,
                metadata: { ...payload.metadata, cycleLabel: event.target.value },
              })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Group name</label>
          <Input
            value={payload.metadata.groupName ?? ""}
            onChange={(event) =>
              onChangePayload({
                ...payload,
                metadata: { ...payload.metadata, groupName: event.target.value },
              })
            }
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Notes</label>
          <Textarea
            rows={2}
            className="min-h-0"
            value={payload.metadata.notes ?? ""}
            onChange={(event) =>
              onChangePayload({
                ...payload,
                metadata: { ...payload.metadata, notes: event.target.value },
              })
            }
          />
        </div>
      </div>
    </section>

    <MacrocycleTable payload={payload} editable onChangePayload={onChangePayload} />

    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#d8e3f2] bg-white p-4">
        <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">Phase Legend</h3>
        <div className="space-y-2">
          {PHASE_ORDER.map((phase) => (
            <div key={phase} className="flex items-center gap-3 rounded-lg border border-[#edf1fb] px-3 py-2">
              <span className={`inline-block min-w-12 rounded px-2 py-1 text-center text-xs font-bold ${PHASE_THEME[phase].className}`}>{phase}</span>
              <span className="text-sm text-[#4b5e82]">{PHASE_THEME[phase].label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#d8e3f2] bg-white p-4">
        <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">Key Metrics</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Total Players</label>
            <Input
              type="number"
              value={payload.keyMetrics.totalPlayers}
              onChange={(event) =>
                onChangePayload({
                  ...payload,
                  keyMetrics: { ...payload.keyMetrics, totalPlayers: parseNumber(event.target.value) },
                })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Groups</label>
            <Input
              type="number"
              value={payload.keyMetrics.groups}
              onChange={(event) =>
                onChangePayload({
                  ...payload,
                  keyMetrics: { ...payload.keyMetrics, groups: parseNumber(event.target.value) },
                })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Sessions/Wk (avg)</label>
            <Input
              type="number"
              value={payload.keyMetrics.sessionsPerWeekAvg}
              onChange={(event) =>
                onChangePayload({
                  ...payload,
                  keyMetrics: { ...payload.keyMetrics, sessionsPerWeekAvg: parseNumber(event.target.value) },
                })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Weeks/Cycle</label>
            <Input
              type="number"
              value={payload.keyMetrics.weeksPerCycle}
              onChange={(event) =>
                onChangePayload({
                  ...payload,
                  keyMetrics: { ...payload.keyMetrics, weeksPerCycle: parseNumber(event.target.value) },
                })
              }
            />
          </div>
        </div>
      </div>
    </section>
  </div>
);

export const MacrocyclePeriodizationDetails = ({ report }: { report: Extract<ReportRecord, { reportType: "macrocycle_periodization" }> }) => (
  <div className="space-y-5">
    <section className="relative overflow-hidden rounded-2xl border border-[#d8e3f2] bg-[#071b3a] px-6 py-6 text-white">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8db3e0]">Macrocycle Periodization</p>
      <h2 className="mt-1 text-2xl font-bold">{report.title}</h2>
      <p className="mt-2 text-sm text-[#c6d8ef]">
        {report.payload.metadata.cycleLabel} {report.payload.metadata.coach ? `· Coach: ${report.payload.metadata.coach}` : ""}
      </p>
    </section>

    <MacrocycleTable payload={report.payload} editable={false} />

    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#d8e3f2] bg-white p-4">
        <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">Phase Legend</h3>
        <div className="space-y-2">
          {PHASE_ORDER.map((phase) => (
            <div key={phase} className="flex items-center gap-3 rounded-lg border border-[#edf1fb] px-3 py-2">
              <span className={`inline-block min-w-12 rounded px-2 py-1 text-center text-xs font-bold ${PHASE_THEME[phase].className}`}>{phase}</span>
              <span className="text-sm text-[#4b5e82]">{PHASE_THEME[phase].label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-[#d8e3f2] bg-white p-4">
        <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">Key Metrics</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-[#edf1fb] px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-[#8799b8]">Total Players</p>
            <p className="text-sm font-semibold text-[#203a61]">{report.payload.keyMetrics.totalPlayers}</p>
          </div>
          <div className="rounded-xl border border-[#edf1fb] px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-[#8799b8]">Groups</p>
            <p className="text-sm font-semibold text-[#203a61]">{report.payload.keyMetrics.groups}</p>
          </div>
          <div className="rounded-xl border border-[#edf1fb] px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-[#8799b8]">Sessions/Wk (avg)</p>
            <p className="text-sm font-semibold text-[#203a61]">{report.payload.keyMetrics.sessionsPerWeekAvg}</p>
          </div>
          <div className="rounded-xl border border-[#edf1fb] px-3 py-2">
            <p className="text-xs uppercase tracking-wide text-[#8799b8]">Weeks/Cycle</p>
            <p className="text-sm font-semibold text-[#203a61]">{report.payload.keyMetrics.weeksPerCycle}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
);
