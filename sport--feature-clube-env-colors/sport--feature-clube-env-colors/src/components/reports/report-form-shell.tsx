import type { PropsWithChildren } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { MesocycleMonthlyPlanPayload } from "@/types/reports";

type ReportFormShellProps = PropsWithChildren<{
  title: string;
  payload: MesocycleMonthlyPlanPayload;
  isSaving: boolean;
  onChangeTitle: (value: string) => void;
  onUpdateMetadata: (patch: Partial<MesocycleMonthlyPlanPayload["metadata"]>) => void;
  onSave: () => void;
}>;

export const ReportFormShell = ({
  title,
  payload,
  isSaving,
  onChangeTitle,
  onUpdateMetadata,
  onSave,
  children,
}: ReportFormShellProps) => {
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-tertiary)]">Report Header</h2>
            <p className="text-sm text-[#7d8ba9]">Monthly plan metadata and report title.</p>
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
              onChange={(event) => onUpdateMetadata({ month: event.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Phase</label>
            <Input value={payload.metadata.phase} onChange={(event) => onUpdateMetadata({ phase: event.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Coach</label>
            <Input value={payload.metadata.coach} onChange={(event) => onUpdateMetadata({ coach: event.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Group name (optional)</label>
            <Input
              value={payload.metadata.groupName ?? ""}
              onChange={(event) => onUpdateMetadata({ groupName: event.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium">Metadata notes</label>
            <Textarea
              rows={3}
              className="min-h-0"
              value={payload.metadata.notes ?? ""}
              onChange={(event) => onUpdateMetadata({ notes: event.target.value })}
            />
          </div>
        </div>
      </section>

      {children}
    </div>
  );
};
