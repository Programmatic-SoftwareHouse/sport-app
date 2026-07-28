import { useState } from "react";
import { Activity, BarChart2, Cpu, Dumbbell, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  PlayerPerformanceMetric,
  PlayerPerformanceMetricKey,
  PlayerTestingPerformancePayload,
  PlayerTestingPerformanceReport,
} from "@/types/reports";

// ─── Metric groups ────────────────────────────────────────────────────────

type MetricGroupKey = "speed" | "power" | "fitness" | "gps" | "scores";

type MetricGroupDef = {
  key: MetricGroupKey;
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  keys: PlayerPerformanceMetricKey[];
};

const METRIC_GROUPS: MetricGroupDef[] = [
  {
    key: "speed",
    label: "Speed",
    Icon: Gauge,
    keys: ["itSpeed5m", "itSpeed30m", "repeatedSprintBest", "repeatedSprintWorst", "fatigueIndexPercent"],
  },
  {
    key: "power",
    label: "Jump / Power",
    Icon: Activity,
    keys: ["jumpCmj", "jumpSsi"],
  },
  {
    key: "fitness",
    label: "Fitness & Body",
    Icon: Dumbbell,
    keys: ["aerobic30_15", "bodyFatPercent", "leanMassKg"],
  },
  {
    key: "gps",
    label: "GPS",
    Icon: Cpu,
    keys: ["gpsTotalDistanceKm", "hsrDistanceM", "peakSpeedKmh"],
  },
  {
    key: "scores",
    label: "Scores",
    Icon: BarChart2,
    keys: ["scoreTechnical", "scorePhysical", "scoreOverall"],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────

const parseNumber = (value: string): number | null => {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const getMetricsByKeys = (
  allMetrics: PlayerPerformanceMetric[],
  keys: PlayerPerformanceMetricKey[],
) => keys.map((k) => allMetrics.find((m) => m.key === k)).filter(Boolean) as PlayerPerformanceMetric[];

// ─── Group tab button ──────────────────────────────────────────────────────

const GroupTab = ({
  label,
  Icon,
  active,
  onClick,
}: {
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  active: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-[var(--color-primary)] text-white shadow-sm"
        : "bg-[#eef3ff] text-[#4f5f83] hover:bg-[#e3ecff]"
    }`}
  >
    <Icon size={14} />
    {label}
  </button>
);

// ─── Per-group metric table (editor) ─────────────────────────────────────

type MetricTableProps = {
  payload: PlayerTestingPerformancePayload;
  groupMetrics: PlayerPerformanceMetric[];
  editable: boolean;
  onChangePayload?: (next: PlayerTestingPerformancePayload) => void;
};

const MetricTable = ({ payload, groupMetrics, editable, onChangePayload }: MetricTableProps) => (
  <div className="overflow-x-auto rounded-xl border border-[#dde6f2]">
    <table className="w-full border-collapse" style={{ minWidth: `${200 + groupMetrics.length * 140}px` }}>
      <thead>
        <tr className="bg-[#071b3a] text-white">
          <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">#</th>
          <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Player</th>
          <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Pos.</th>
          {groupMetrics.map((m) => (
            <th key={m.key} className="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wide">
              {m.label}
            </th>
          ))}
        </tr>
        <tr className="bg-[#0f2b52] text-[#a8c4e4]">
          <th className="px-3 py-1.5 text-[10px]" />
          <th className="px-3 py-1.5 text-[10px]" />
          <th className="px-3 py-1.5 text-[10px]" />
          {groupMetrics.map((m) => (
            <th key={`${m.key}-unit`} className="px-3 py-1.5 text-center text-[10px] font-medium">
              {m.unit}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {payload.rows.map((row, rowIndex) => (
          <tr key={row.memberId} className={rowIndex % 2 === 0 ? "bg-white" : "bg-[#f9fbff]"}>
            <td className="border-t border-[#e6edf7] px-3 py-2.5 text-center text-sm font-semibold text-[#203a61]">
              {rowIndex + 1}
            </td>
            <td className="border-t border-[#e6edf7] px-3 py-2.5 text-sm font-semibold text-[#203a61]">
              {row.playerName}
            </td>
            <td className="border-t border-[#e6edf7] px-3 py-2.5 text-sm text-[#4f5f83]">
              {editable && onChangePayload ? (
                <Input
                  value={row.position}
                  className="h-8 w-24"
                  placeholder="FW, MF…"
                  onChange={(e) =>
                    onChangePayload({
                      ...payload,
                      rows: payload.rows.map((r) =>
                        r.memberId === row.memberId ? { ...r, position: e.target.value } : r,
                      ),
                    })
                  }
                />
              ) : (
                row.position || "—"
              )}
            </td>
            {groupMetrics.map((m) => (
              <td key={`${row.memberId}-${m.key}`} className="border-t border-[#e6edf7] px-3 py-2.5 text-center">
                {editable && onChangePayload ? (
                  <Input
                    className="h-8 w-24 text-center"
                    placeholder="—"
                    value={row.values[m.key] ?? ""}
                    onChange={(e) =>
                      onChangePayload({
                        ...payload,
                        rows: payload.rows.map((r) =>
                          r.memberId === row.memberId
                            ? { ...r, values: { ...r.values, [m.key]: parseNumber(e.target.value) } }
                            : r,
                        ),
                      })
                    }
                  />
                ) : (
                  <span className={`text-sm ${row.values[m.key] !== null ? "text-[#2d3a58] font-medium" : "text-[#b0bfd4]"}`}>
                    {row.values[m.key] ?? "—"}
                  </span>
                )}
              </td>
            ))}
          </tr>
        ))}

        {/* Target / Benchmark row */}
        <tr className="bg-[#eef4ff]">
          <td
            colSpan={3}
            className="border-t border-[#d8e8f7] px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[#334b70]"
          >
            Target
          </td>
          {groupMetrics.map((m) => (
            <td key={`target-${m.key}`} className="border-t border-[#d8e8f7] px-3 py-2.5 text-center">
              {editable && onChangePayload ? (
                <Input
                  className="h-8 w-24 text-center text-xs"
                  placeholder="e.g. >45"
                  value={payload.targets[m.key] ?? ""}
                  onChange={(e) =>
                    onChangePayload({
                      ...payload,
                      targets: { ...payload.targets, [m.key]: e.target.value },
                    })
                  }
                />
              ) : (
                <span className="text-xs font-semibold text-[#334b70]">{payload.targets[m.key] ?? "—"}</span>
              )}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  </div>
);

// ─── Editor ───────────────────────────────────────────────────────────────

type PlayerTestingEditorProps = {
  title: string;
  payload: PlayerTestingPerformancePayload;
  isSaving: boolean;
  onChangeTitle: (value: string) => void;
  onChangePayload: (next: PlayerTestingPerformancePayload) => void;
  onSave: () => void;
};

export const PlayerTestingPerformanceEditor = ({
  title,
  payload,
  isSaving,
  onChangeTitle,
  onChangePayload,
  onSave,
}: PlayerTestingEditorProps) => {
  const [activeGroup, setActiveGroup] = useState<MetricGroupKey>("speed");
  const currentGroup = METRIC_GROUPS.find((g) => g.key === activeGroup)!;
  const groupMetrics = getMetricsByKeys(payload.metrics, currentGroup.keys);

  const filledCount = payload.rows.reduce(
    (sum, row) =>
      sum +
      Object.values(row.values).filter((v) => v !== null && v !== undefined).length,
    0,
  );
  const totalCells = payload.rows.length * payload.metrics.length;

  return (
    <div className="space-y-5">
      {/* ── Header form ──────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-[#d8e3f2] bg-white p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-tertiary)]">Player Testing & Performance</h2>
            <p className="text-sm text-[#7689ad]">
              {payload.rows.length} players · {filledCount}/{totalCells} values filled
            </p>
          </div>
          <Button onClick={onSave} isLoading={isSaving}>
            Save report
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-3">
            <label className="mb-1 block text-sm font-medium">Title</label>
            <Input value={title} onChange={(e) => onChangeTitle(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Month *</label>
            <Input
              type="month"
              value={payload.metadata.month}
              onChange={(e) =>
                onChangePayload({ ...payload, metadata: { ...payload.metadata, month: e.target.value } })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Season</label>
            <Input
              value={payload.metadata.season}
              placeholder="e.g. 2025–2026"
              onChange={(e) =>
                onChangePayload({ ...payload, metadata: { ...payload.metadata, season: e.target.value } })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Coach</label>
            <Input
              value={payload.metadata.coach}
              onChange={(e) =>
                onChangePayload({ ...payload, metadata: { ...payload.metadata, coach: e.target.value } })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Group</label>
            <Input value={payload.metadata.groupName} disabled className="cursor-not-allowed opacity-60" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium">Notes</label>
            <Textarea
              rows={2}
              className="min-h-0"
              value={payload.metadata.notes ?? ""}
              onChange={(e) =>
                onChangePayload({ ...payload, metadata: { ...payload.metadata, notes: e.target.value } })
              }
            />
          </div>
        </div>
      </section>

      {/* ── Metric entry (tabbed by group) ───────────────────────────── */}
      <section className="rounded-2xl border border-[#d8e3f2] bg-white p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[var(--color-tertiary)]">Performance Data</h3>
          <p className="mt-0.5 text-sm text-[#7d8ba9]">
            Select a metric category to fill in data. Scroll horizontally if needed.
          </p>
        </div>

        {/* Tab strip */}
        <div className="mb-4 flex flex-wrap gap-2">
          {METRIC_GROUPS.map((group) => {
            const groupMetrics = getMetricsByKeys(payload.metrics, group.keys);
            const filled = payload.rows.filter((row) =>
              groupMetrics.some((m) => row.values[m.key] !== null),
            ).length;
            return (
              <div key={group.key} className="flex flex-col items-center gap-0.5">
                <GroupTab
                  label={group.label}
                  Icon={group.Icon}
                  active={activeGroup === group.key}
                  onClick={() => setActiveGroup(group.key)}
                />
                {filled > 0 ? (
                  <span className="text-[9px] font-medium text-[#6d9eeb]">{filled}/{payload.rows.length}</span>
                ) : (
                  <span className="text-[9px] text-[#b0bfd4]">empty</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Metric table for current group */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <currentGroup.Icon size={15} className="text-[var(--color-primary)]" />
            <h4 className="text-sm font-semibold text-[var(--color-tertiary)]">{currentGroup.label}</h4>
            <span className="text-xs text-[#9aaac4]">{groupMetrics.length} metrics</span>
          </div>
          <MetricTable
            payload={payload}
            groupMetrics={groupMetrics}
            editable
            onChangePayload={onChangePayload}
          />
        </div>
      </section>
    </div>
  );
};

// ─── Details (read-only view) ─────────────────────────────────────────────

export const PlayerTestingPerformanceDetails = ({
  report,
  memberId,
  isAdminView,
}: {
  report: PlayerTestingPerformanceReport;
  memberId?: string;
  isAdminView?: boolean;
}) => {
  const [activeGroup, setActiveGroup] = useState<MetricGroupKey>("scores");
  const rows = isAdminView
    ? report.payload.rows
    : report.payload.rows.filter((r) => r.memberId === memberId);
  const currentGroup = METRIC_GROUPS.find((g) => g.key === activeGroup)!;
  const groupMetrics = getMetricsByKeys(report.payload.metrics, currentGroup.keys);

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#d8e3f2] bg-[#071b3a] px-6 py-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8db3e0]">
          Player Testing & Performance
        </p>
        <h2 className="mt-1 text-2xl font-bold">{report.title}</h2>
        <p className="mt-2 text-sm text-[#c6d8ef]">
          {report.payload.metadata.groupName}
          {report.payload.metadata.coach ? ` · Coach: ${report.payload.metadata.coach}` : ""}
          {report.payload.metadata.season ? ` · Season: ${report.payload.metadata.season}` : ""}
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          {[
            { label: "Players", value: rows.length },
            { label: "Metrics", value: report.payload.metrics.length },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/15 bg-white/8 px-4 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/50">{item.label}</p>
              <p className="text-lg font-bold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {rows.length === 0 ? (
        <section className="rounded-2xl border border-[#d8e3f2] bg-white p-6 text-center text-sm text-[#7d8ba9]">
          No player data available for your profile in this report.
        </section>
      ) : (
        <section className="rounded-2xl border border-[#d8e3f2] bg-white p-5">
          <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">Performance Data</h3>

          {/* Tab strip */}
          <div className="mb-4 flex flex-wrap gap-2">
            {METRIC_GROUPS.map((group) => (
              <GroupTab
                key={group.key}
                label={group.label}
                Icon={group.Icon}
                active={activeGroup === group.key}
                onClick={() => setActiveGroup(group.key)}
              />
            ))}
          </div>

          <MetricTable
            payload={report.payload}
            groupMetrics={groupMetrics}
            editable={false}
          />
        </section>
      )}
    </div>
  );
};
