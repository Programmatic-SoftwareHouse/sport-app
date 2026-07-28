import { Textarea } from "@/components/ui/textarea";
import { MesocycleSectionTable } from "@/components/reports/mesocycle-section-table";
import type { MesocycleMonthlyPlanPayload, MesocycleSectionKey, WeekKey, WeeklyValue } from "@/types/reports";

type MesocyclePlanEditorProps = {
  payload: MesocycleMonthlyPlanPayload;
  onUpdateWeekLabel: (week: WeekKey, label: string) => void;
  onUpdateRowValue: (section: MesocycleSectionKey, rowKey: string, week: WeekKey, value: WeeklyValue) => void;
  onUpdateCoachNotes: (value: string) => void;
};

export const MesocyclePlanEditor = ({
  payload,
  onUpdateWeekLabel,
  onUpdateRowValue,
  onUpdateCoachNotes,
}: MesocyclePlanEditorProps) => {
  return (
    <div className="space-y-4">
      <MesocycleSectionTable
        title="Physical"
        rows={payload.sections.physical}
        weekLabels={payload.weeks}
        onWeekLabelChange={onUpdateWeekLabel}
        onRowValueChange={(rowKey, week, value) => onUpdateRowValue("physical", rowKey, week, value)}
      />

      <MesocycleSectionTable
        title="Technical"
        rows={payload.sections.technical}
        weekLabels={payload.weeks}
        onWeekLabelChange={onUpdateWeekLabel}
        onRowValueChange={(rowKey, week, value) => onUpdateRowValue("technical", rowKey, week, value)}
      />

      <MesocycleSectionTable
        title="Tactical"
        rows={payload.sections.tactical}
        weekLabels={payload.weeks}
        onWeekLabelChange={onUpdateWeekLabel}
        onRowValueChange={(rowKey, week, value) => onUpdateRowValue("tactical", rowKey, week, value)}
      />

      <MesocycleSectionTable
        title="Testing & Data"
        rows={payload.sections.testingData}
        weekLabels={payload.weeks}
        onWeekLabelChange={onUpdateWeekLabel}
        onRowValueChange={(rowKey, week, value) => onUpdateRowValue("testingData", rowKey, week, value)}
      />

      <MesocycleSectionTable
        title="Wellness"
        rows={payload.sections.wellness}
        weekLabels={payload.weeks}
        onWeekLabelChange={onUpdateWeekLabel}
        onRowValueChange={(rowKey, week, value) => onUpdateRowValue("wellness", rowKey, week, value)}
      />

      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
        <h3 className="mb-2 text-base font-semibold text-[var(--color-tertiary)]">Coach Notes</h3>
        <Textarea
          value={payload.sections.coachNotes}
          onChange={(event) => onUpdateCoachNotes(event.target.value)}
          placeholder="Add free-text notes for the monthly plan."
        />
      </section>
    </div>
  );
};
