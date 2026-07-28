import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/components/ui/toast";
import { MacrocyclePeriodizationEditor } from "@/components/reports/macrocycle-periodization";
import { MesocyclePlanEditor } from "@/components/reports/mesocycle-plan-editor";
import { PlayerTestingPerformanceEditor } from "@/components/reports/player-testing-performance";
import { ReportFormShell } from "@/components/reports/report-form-shell";
import { validateMacrocyclePayload, validateMesocyclePayload, validatePlayerTestingPayload } from "@/features/reports/report-validation";
import { getCurrentReportUser } from "@/features/reports/report-user-resolver";
import { usePageTitle } from "@/hooks/use-page-title";
import { reportsService } from "@/services/reports.service";
import type {
  MacrocyclePeriodizationPayload,
  MesocycleMonthlyPlanPayload,
  MesocycleSectionKey,
  PlayerTestingPerformancePayload,
  ReportRecord,
  WeekKey,
  WeeklyValue,
} from "@/types/reports";

const isMesocyclePayload = (reportType: ReportRecord["reportType"], payload: ReportRecord["payload"]): payload is MesocycleMonthlyPlanPayload =>
  reportType === "mesocycle_monthly_plan";

const isMacrocyclePayload = (
  reportType: ReportRecord["reportType"],
  payload: ReportRecord["payload"],
): payload is MacrocyclePeriodizationPayload => reportType === "macrocycle_periodization";

const isPlayerTestingPayload = (
  reportType: ReportRecord["reportType"],
  payload: ReportRecord["payload"],
): payload is PlayerTestingPerformancePayload => reportType === "player_testing_performance_tracking";

export const ReportEditPage = () => {
  usePageTitle("Edit Report");
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const reportQuery = useQuery({
    queryKey: ["reports", "detail", reportId],
    queryFn: () => reportsService.getReportById(reportId!),
    enabled: Boolean(reportId),
  });

  const report = reportQuery.data;
  const [title, setTitle] = useState("");
  const [payload, setPayload] = useState<ReportRecord["payload"] | null>(null);

  useEffect(() => {
    if (!report) return;
    if (payload) return;
    setTitle(report.title);
    setPayload(report.payload);
  }, [payload, report]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!reportId || !payload) throw new Error("Report data is missing.");
      if (!report) throw new Error("Report data is missing.");
      if (!title.trim()) throw new Error("Title is required.");
      if (report.reportType === "mesocycle_monthly_plan") {
        const parsedPayload = validateMesocyclePayload(payload as MesocycleMonthlyPlanPayload);
        if (!parsedPayload.success) {
          throw new Error(parsedPayload.error.issues[0]?.message ?? "Invalid report payload.");
        }
      } else if (report.reportType === "macrocycle_periodization") {
        const parsedPayload = validateMacrocyclePayload(payload as MacrocyclePeriodizationPayload);
        if (!parsedPayload.success) {
          throw new Error(parsedPayload.error.issues[0]?.message ?? "Invalid report payload.");
        }
      } else {
        const parsedPayload = validatePlayerTestingPayload(payload as PlayerTestingPerformancePayload);
        if (!parsedPayload.success) {
          throw new Error(parsedPayload.error.issues[0]?.message ?? "Invalid report payload.");
        }
      }
      const currentUser = await getCurrentReportUser();
      await reportsService.updateReport(reportId, {
        title: title.trim(),
        payload,
        updatedBy: currentUser,
      });
    },
    onSuccess: async () => {
      pushToast("Report saved successfully.", "success");
      await queryClient.invalidateQueries({ queryKey: ["reports", "detail", reportId] });
      await queryClient.invalidateQueries({ queryKey: ["reports", "club"] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  if (reportQuery.isLoading) return <PageLoader label="Loading report..." />;
  if (reportQuery.isError || !report || !payload) {
    return <EmptyState title="Report not found" description="The report may have been removed or is unavailable." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" onClick={() => navigate(`/reports/${report.id}`)}>
          <ArrowLeft size={14} />
          Back to details
        </Button>
        <p className="text-sm text-[#7d8ba9]">
          Target: <span className="font-medium text-[#4f5f83]">{report.targetName}</span>
        </p>
      </div>

      {isMesocyclePayload(report.reportType, payload) ? (
        <ReportFormShell
          title={title}
          payload={payload}
          isSaving={saveMutation.isPending}
          onChangeTitle={setTitle}
          onUpdateMetadata={(patch) => {
            setPayload((current) =>
              current && isMesocyclePayload(report.reportType, current)
                ? { ...current, metadata: { ...current.metadata, ...patch } }
                : current,
            );
          }}
          onSave={() => saveMutation.mutate()}
        >
          <MesocyclePlanEditor
            payload={payload}
            onUpdateWeekLabel={(week: WeekKey, label: string) => {
              setPayload((current) =>
                current && isMesocyclePayload(report.reportType, current)
                  ? { ...current, weeks: { ...current.weeks, [week]: label } }
                  : current,
              );
            }}
            onUpdateRowValue={(section: MesocycleSectionKey, rowKey: string, week: WeekKey, value: WeeklyValue) => {
              setPayload((current) => {
                if (!current || !isMesocyclePayload(report.reportType, current)) return current;
                return {
                  ...current,
                  sections: {
                    ...current.sections,
                    [section]: current.sections[section].map((row) =>
                      row.key === rowKey
                        ? {
                            ...row,
                            values: {
                              ...row.values,
                              [week]: value,
                            },
                          }
                        : row,
                    ),
                  },
                };
              });
            }}
            onUpdateCoachNotes={(value) =>
              setPayload((current) =>
                current && isMesocyclePayload(report.reportType, current)
                  ? {
                      ...current,
                      sections: {
                        ...current.sections,
                        coachNotes: value,
                      },
                    }
                  : current,
              )
            }
          />
        </ReportFormShell>
      ) : null}

      {isMacrocyclePayload(report.reportType, payload) ? (
        <MacrocyclePeriodizationEditor
          title={title}
          payload={payload}
          isSaving={saveMutation.isPending}
          onChangeTitle={setTitle}
          onChangePayload={(next) => setPayload(next)}
          onSave={() => saveMutation.mutate()}
        />
      ) : null}

      {isPlayerTestingPayload(report.reportType, payload) ? (
        <PlayerTestingPerformanceEditor
          title={title}
          payload={payload}
          isSaving={saveMutation.isPending}
          onChangeTitle={setTitle}
          onChangePayload={(next) => setPayload(next)}
          onSave={() => saveMutation.mutate()}
        />
      ) : null}
    </div>
  );
};
