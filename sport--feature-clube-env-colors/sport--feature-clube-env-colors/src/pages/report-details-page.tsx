import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Pencil, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/components/ui/toast";
import { MacrocyclePeriodizationDetails } from "@/components/reports/macrocycle-periodization";
import { MacrocycleChartsSection } from "@/components/reports/charts/macrocycle-charts-section";
import { MesocycleChartsSection } from "@/components/reports/charts/mesocycle-charts-section";
import { PlayerTestingChartsSection } from "@/components/reports/charts/player-testing-charts-section";
import { PlayerTestingPerformanceDetails } from "@/components/reports/player-testing-performance";
import { isSuperAdminFromRoles, normalizeRoleName } from "@/features/authorization/superadmin";
import { reportTypeConfig } from "@/features/reports/report-registry";
import { exportReportPdf } from "@/features/reports/report-pdf-export";
import { getReportAuditUserName } from "@/features/reports/report-user-resolver";
import { usePageTitle } from "@/hooks/use-page-title";
import { reportsService } from "@/services/reports.service";
import { profileService } from "@/services/profile.service";
import type { MesocycleRow, WeekKey } from "@/types/reports";

const weekKeys: WeekKey[] = ["week1", "week2", "week3", "week4", "week5"];

const ReadOnlySection = ({ title, rows, weekLabels }: { title: string; rows: MesocycleRow[]; weekLabels: Record<WeekKey, string> }) => (
  <section className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
    <h3 className="mb-3 text-base font-semibold text-[var(--color-tertiary)]">{title}</h3>
    <div className="overflow-x-auto rounded-xl border border-[#e8edf8]">
      <table className="min-w-[860px] w-full border-collapse">
        <thead>
          <tr className="bg-[#f6f9ff]">
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#6f7f9f]">Metric</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#6f7f9f]">Note</th>
            {weekKeys.map((week) => (
              <th key={week} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#6f7f9f]">
                {weekLabels[week]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-[#edf1fb]">
              <td className="px-3 py-3 text-sm font-medium text-[var(--color-tertiary)]">{row.label}</td>
              <td className="px-3 py-3 text-xs text-[#6f7f9f]">{row.metricNote}</td>
              {weekKeys.map((week) => (
                <td key={`${row.key}-${week}`} className="px-3 py-3 text-sm text-[#4f5f83]">
                  {typeof row.values[week] === "boolean" ? (row.values[week] ? "Yes" : "No") : (row.values[week] ?? "-")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

export const ReportDetailsPage = () => {
  usePageTitle("Report Details");
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const reportQuery = useQuery({
    queryKey: ["reports", "detail", reportId],
    queryFn: () => reportsService.getReportById(reportId!),
    enabled: Boolean(reportId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => reportsService.deleteReport(reportId!),
    onSuccess: async () => {
      pushToast("Report deleted successfully.", "success");
      await queryClient.invalidateQueries({ queryKey: ["reports", "club"] });
      navigate("/reports");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const report = reportQuery.data;
  const reportUsersQuery = useQuery({
    queryKey: ["reports", "audit-users", report?.clubId],
    queryFn: () => reportsService.getMemberTargets(report!.clubId),
    enabled: Boolean(report?.clubId),
  });
  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });
  const reportUserLookup = useMemo(
    () => {
      const entries = (reportUsersQuery.data ?? []).map((item) => [item.id, item.name] as const);
      const profile = profileQuery.data?.data;
      if (profile) {
        entries.push([profile.id, profile.userName]);
      }
      return new Map(entries);
    },
    [profileQuery.data, reportUsersQuery.data],
  );
  const createdByName = report ? getReportAuditUserName(report.createdBy, reportUserLookup) : "Unknown user";
  const updatedByName = report ? getReportAuditUserName(report.updatedBy, reportUserLookup) : "Unknown user";
  const profile = profileQuery.data?.data;
  const isAdminView =
    isSuperAdminFromRoles(profile?.roles) ||
    (profile?.roles ?? []).some((role) => normalizeRoleName(role).includes("admin"));
  const exportMutation = useMutation({
    mutationFn: async () => {
      if (!report) {
        throw new Error("Report not available.");
      }
      await exportReportPdf({
        report,
        createdByName,
        updatedByName,
      });
    },
    onSuccess: () => pushToast("PDF exported successfully.", "success"),
    onError: () => pushToast("Couldn’t export the report right now. Please try again.", "error"),
  });
  const metadataRows = useMemo(
    () =>
      report
        ? [
            { label: "Type", value: reportTypeConfig[report.reportType]?.displayTitle ?? report.reportType },
            { label: "Target", value: `${report.targetName} (${report.targetType})` },
            { label: "Created by", value: createdByName },
            { label: "Updated by", value: updatedByName },
            { label: "Created at", value: new Date(report.createdAt).toLocaleString() },
            { label: "Updated at", value: new Date(report.updatedAt).toLocaleString() },
          ]
        : [],
    [createdByName, report, updatedByName],
  );

  if (reportQuery.isLoading) return <PageLoader label="Loading report..." />;
  if (reportQuery.isError || !report) {
    return <EmptyState title="Report not found" description="The report may have been removed or you no longer have access." />;
  }

  const chartsSupported = reportTypeConfig[report.reportType]?.chartsSupported ?? false;

  return (
    <div className="space-y-5">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[var(--color-tertiary)]">{report.title}</h1>
            <p className="text-sm text-[#7d8ba9]">
              Month: {report.payload.metadata.month}{" "}
              {"phase" in report.payload.metadata && report.payload.metadata.phase ? `· ${report.payload.metadata.phase}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            {chartsSupported ? (
              <Button variant="outline" onClick={() => exportMutation.mutate()} isLoading={exportMutation.isPending}>
                <Download size={14} />
                Export PDF
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => navigate(`/reports/${report.id}/edit`)}>
              <Pencil size={14} />
              Edit
            </Button>
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={14} />
              Delete
            </Button>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {metadataRows.map((item) => (
            <div key={item.label} className="rounded-xl border border-[#edf1fb] px-3 py-2">
              <p className="text-xs font-medium uppercase tracking-wide text-[#8da0c3]">{item.label}</p>
              <p className="text-sm text-[#4f5f83]">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Charts section ───────────────────────────────────────────────── */}
      {chartsSupported && report.reportType === "mesocycle_monthly_plan" ? <MesocycleChartsSection report={report} /> : null}
      {chartsSupported && report.reportType === "macrocycle_periodization" ? <MacrocycleChartsSection report={report} /> : null}
      {chartsSupported && report.reportType === "player_testing_performance_tracking" ? <PlayerTestingChartsSection report={report} /> : null}

      {/* ── Detailed tables ──────────────────────────────────────────────── */}
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-[#e2e9f5]" />
          <span className="text-xs font-semibold uppercase tracking-wide text-[#9aaac4]">Detailed data</span>
          <div className="h-px flex-1 bg-[#e2e9f5]" />
        </div>
      </div>

      {report.reportType === "mesocycle_monthly_plan" ? (
        <>
          <ReadOnlySection title="Physical" rows={report.payload.sections.physical} weekLabels={report.payload.weeks} />
          <ReadOnlySection title="Technical" rows={report.payload.sections.technical} weekLabels={report.payload.weeks} />
          <ReadOnlySection title="Tactical" rows={report.payload.sections.tactical} weekLabels={report.payload.weeks} />
          <ReadOnlySection title="Testing & Data" rows={report.payload.sections.testingData} weekLabels={report.payload.weeks} />
          <ReadOnlySection title="Wellness" rows={report.payload.sections.wellness} weekLabels={report.payload.weeks} />

          <section className="rounded-2xl border border-[#e2e9f5] bg-white p-4">
            <h3 className="text-base font-semibold text-[var(--color-tertiary)]">Coach Notes</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-[#4f5f83]">{report.payload.sections.coachNotes || "-"}</p>
          </section>
        </>
      ) : null}
      {report.reportType === "macrocycle_periodization" ? (
        <MacrocyclePeriodizationDetails report={report} />
      ) : null}
      {report.reportType === "player_testing_performance_tracking" ? (
        <PlayerTestingPerformanceDetails report={report} memberId={profile?.id} isAdminView={isAdminView} />
      ) : null}

      <ConfirmDialog
        isOpen={confirmDelete}
        title="Delete report"
        message={`Delete "${report.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
};
