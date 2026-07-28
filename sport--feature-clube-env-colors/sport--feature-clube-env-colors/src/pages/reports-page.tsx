import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { ReportTargetSelector } from "@/components/reports/report-target-selector";
import { ReportsTable } from "@/components/reports/reports-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import {
  createDefaultMacrocyclePayload,
  createDefaultMesocyclePayload,
  createDefaultPlayerTestingPayload,
  reportTypeOptions,
} from "@/features/reports/report-registry";
import { getCurrentReportUser } from "@/features/reports/report-user-resolver";
import { reportCreateSchema } from "@/features/reports/report-validation";
import { usePageTitle } from "@/hooks/use-page-title";
import { reportsService } from "@/services/reports.service";
import type { ReportRecord, ReportTargetType, ReportType } from "@/types/reports";

type CreateReportForm = {
  reportType: ReportType;
  title: string;
  month: string;
  targetType: ReportTargetType;
  targetId: string;
  targetName: string;
  selectedMemberIds: string[];
};

const createDefaultCreateForm = (): CreateReportForm => ({
  reportType: "mesocycle_monthly_plan",
  title: "",
  month: "",
  targetType: "club",
  targetId: "",
  targetName: "",
  selectedMemberIds: [],
});

export const ReportsPage = () => {
  usePageTitle("Reports");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const selectedSportId = useSessionStore((state) => state.selectedSportId);

  const [search, setSearch] = useState("");
  const [reportTypeFilter, setReportTypeFilter] = useState<string>("all");
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [deletingReport, setDeletingReport] = useState<ReportRecord | null>(null);
  const [createForm, setCreateForm] = useState<CreateReportForm>(createDefaultCreateForm);

  const reportsQuery = useQuery({
    queryKey: ["reports", "club", selectedClubId],
    queryFn: () => reportsService.getClubReports(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const clubTargetQuery = useQuery({
    queryKey: ["reports", "targets", "club", selectedClubId],
    queryFn: () => reportsService.getClubTarget(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const groupsQuery = useQuery({
    queryKey: ["reports", "targets", "groups", selectedSportId],
    queryFn: () => reportsService.getGroupTargets(selectedClubId!, selectedSportId ?? undefined),
    enabled: Boolean(selectedClubId),
  });

  const membersQuery = useQuery({
    queryKey: ["reports", "targets", "members", selectedClubId],
    queryFn: () => reportsService.getMemberTargets(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });
  const groupMembersQuery = useQuery({
    queryKey: ["reports", "targets", "group-members", selectedClubId, createForm.targetId],
    queryFn: () => reportsService.getGroupMemberTargets(selectedClubId!, createForm.targetId),
    enabled:
      Boolean(selectedClubId) &&
      isCreateModalOpen &&
      (createForm.reportType === "macrocycle_periodization" || createForm.reportType === "player_testing_performance_tracking") &&
      Boolean(createForm.targetId),
  });

  const createReportMutation = useMutation({
    mutationFn: async (form: CreateReportForm) => {
      if (!selectedClubId) throw new Error("Club is required.");
      const parsed = reportCreateSchema.safeParse(form);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Please complete required fields.");
      }
      const currentUser = await getCurrentReportUser();
      const selectedMembers = (groupMembersQuery.data ?? []).filter((member) => form.selectedMemberIds.includes(member.id));
      if (form.reportType === "macrocycle_periodization") {
        if (!form.targetId || !form.targetName) {
          throw new Error("Please select a group.");
        }
        if (form.selectedMemberIds.length === 0) {
          throw new Error("Please select at least one member from the selected group.");
        }
        const payload = createDefaultMacrocyclePayload(form.month);
        if (selectedMembers.length === 0) {
          throw new Error("Selected members are no longer available in this group.");
        }
        const phaseTemplate = { ...payload.rows[0].values };
        payload.rows = [
          {
            key: `group-${form.targetId}`,
            label: form.targetName,
            values: { ...phaseTemplate },
          },
          ...selectedMembers.map((member, index) => ({
            key: `member-${member.id}-${index}`,
            label: member.name,
            values: { ...phaseTemplate },
          })),
        ];
        payload.metadata.groupName = form.targetName;
        payload.keyMetrics.totalPlayers = selectedMembers.length;
        payload.keyMetrics.groups = 1;
        return reportsService.createReport({
          clubId: selectedClubId,
          reportType: form.reportType,
          title: form.title.trim(),
          createdBy: currentUser,
          updatedBy: currentUser,
          targetType: "group",
          targetId: form.targetId,
          targetName: form.targetName,
          payload,
        });
      }
      if (form.reportType === "player_testing_performance_tracking") {
        if (!form.targetId || !form.targetName) {
          throw new Error("Please select a group.");
        }
        if (form.selectedMemberIds.length === 0) {
          throw new Error("Please select at least one member from the selected group.");
        }
        if (selectedMembers.length === 0) {
          throw new Error("Selected members are no longer available in this group.");
        }
        const payload = createDefaultPlayerTestingPayload(form.month, form.targetId, form.targetName, selectedMembers);
        return reportsService.createReport({
          clubId: selectedClubId,
          reportType: form.reportType,
          title: form.title.trim(),
          createdBy: currentUser,
          updatedBy: currentUser,
          targetType: "group",
          targetId: form.targetId,
          targetName: form.targetName,
          payload,
        });
      }

      const payload = createDefaultMesocyclePayload(form.month);
      if (form.targetType === "group") {
        payload.metadata.groupName = form.targetName;
      }

      return reportsService.createReport({
        clubId: selectedClubId,
        reportType: form.reportType,
        title: form.title.trim(),
        createdBy: currentUser,
        updatedBy: currentUser,
        targetType: form.targetType,
        targetId: form.targetId,
        targetName: form.targetName,
        payload,
      });
    },
    onSuccess: async (reportId) => {
      pushToast("Report created successfully.", "success");
      setIsCreateModalOpen(false);
      setCreateForm(createDefaultCreateForm());
      await queryClient.invalidateQueries({ queryKey: ["reports", "club", selectedClubId] });
      void navigate(`/reports/${reportId}/edit`);
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const deleteReportMutation = useMutation({
    mutationFn: (reportId: string) => reportsService.deleteReport(reportId),
    onSuccess: async () => {
      pushToast("Report deleted successfully.", "success");
      setDeletingReport(null);
      await queryClient.invalidateQueries({ queryKey: ["reports", "club", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const groupTargets = groupsQuery.data ?? [];
  const memberTargets = membersQuery.data ?? [];
  const clubTarget = clubTargetQuery.data ?? null;

  useEffect(() => {
    if (!isCreateModalOpen) return;
    if (createForm.targetType !== "club") return;
    if (!clubTarget) return;
    setCreateForm((current) => ({
      ...current,
      targetId: clubTarget.id,
      targetName: clubTarget.name,
    }));
  }, [clubTarget, createForm.targetType, isCreateModalOpen]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (reportsQuery.data ?? []).filter((report) => {
      if (reportTypeFilter !== "all" && report.reportType !== reportTypeFilter) return false;
      if (targetTypeFilter !== "all" && report.targetType !== targetTypeFilter) return false;
      if (!q) return true;
      return report.title.toLowerCase().includes(q) || report.targetName.toLowerCase().includes(q);
    });
  }, [reportTypeFilter, reportsQuery.data, search, targetTypeFilter]);

  const reports = reportsQuery.data ?? [];
  const isLoading = reportsQuery.isLoading;
  const isError = reportsQuery.isError;
  const hasNoReports = !isLoading && !isError && reports.length === 0;
  const hasReports = !isLoading && !isError && reports.length > 0;

  useEffect(() => {
    if (!isError) return;
    console.error("Failed to load reports", reportsQuery.error);
  }, [isError, reportsQuery.error]);

  if (!selectedClubId) {
    return <EmptyState title="Select club first" description="Choose a club from the sidebar before creating reports." />;
  }

  if (isLoading) return <PageLoader label="Loading reports..." />;
  if (isError) {
    return (
      <EmptyState
        title="Something went wrong"
        description="We couldn’t load your reports. Please try again."
        actionLabel="Retry"
        onAction={() => {
          void reportsQuery.refetch();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Reports</h1>
            <p className="mt-1 text-sm text-[#8aabcf]">Create and manage club, group, and member reports.</p>
          </div>
          {hasReports ? (
            <Button
              variant="outline"
              className="border-white/35 bg-white/10 text-white hover:bg-white/20"
              onClick={() => {
                setCreateForm(createDefaultCreateForm());
                setIsCreateModalOpen(true);
              }}
            >
              <Plus size={14} />
              Create Report
            </Button>
          ) : null}
        </div>
      </div>

      {hasReports ? (
        <>
          <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
            <div className="grid gap-3 md:grid-cols-4">
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-[#5f6d8a]">Search</label>
                <SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title or target name..." />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#5f6d8a]">Report type</label>
                <Select
                  value={reportTypeFilter}
                  onChange={setReportTypeFilter}
                  options={[{ value: "all", label: "All types" }, ...reportTypeOptions]}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#5f6d8a]">Target type</label>
                <Select
                  value={targetTypeFilter}
                  onChange={setTargetTypeFilter}
                  options={[
                    { value: "all", label: "All targets" },
                    { value: "club", label: "Club" },
                    { value: "group", label: "Group" },
                    { value: "member", label: "Member" },
                  ]}
                />
              </div>
            </div>
          </section>

          <ReportsTable
            rows={filteredReports}
            onOpen={(id) => navigate(`/reports/${id}`)}
            onEdit={(id) => navigate(`/reports/${id}/edit`)}
            onDelete={setDeletingReport}
          />
        </>
      ) : null}

      {hasNoReports ? (
        <EmptyState
          title="No reports yet"
          description="Start by creating your first report"
          actionLabel="Create Report"
          onAction={() => {
            setCreateForm(createDefaultCreateForm());
            setIsCreateModalOpen(true);
          }}
        />
      ) : null}

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create report"
        description="Choose report type and ownership target."
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            createReportMutation.mutate(createForm);
          }}
        >
          <div>
            <label className="mb-1 block text-sm font-medium">Report type</label>
            <Select
              value={createForm.reportType}
              onChange={(value) =>
                setCreateForm((current) => {
                  const nextType = value as ReportType;
                  if (nextType === "macrocycle_periodization" || nextType === "player_testing_performance_tracking") {
                    return {
                      ...current,
                      reportType: nextType,
                      targetType: "group",
                      targetId: "",
                      targetName: "",
                      selectedMemberIds: [],
                    };
                  }
                  return {
                    ...current,
                    reportType: nextType,
                    selectedMemberIds: [],
                  };
                })
              }
              options={reportTypeOptions}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Title</label>
            <Input
              value={createForm.title}
              onChange={(event) => setCreateForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="e.g. April Mesocycle - U17"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Month *</label>
            <Input
              type="month"
              value={createForm.month}
              onChange={(event) => setCreateForm((current) => ({ ...current, month: event.target.value }))}
            />
          </div>

          {createForm.reportType === "macrocycle_periodization" || createForm.reportType === "player_testing_performance_tracking" ? (
            <div className="space-y-3 rounded-xl border border-[#e2e9f5] bg-[#f9fbff] p-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Group *</label>
                <Select
                  value={createForm.targetId}
                  onChange={(value) => {
                    const selectedGroup = groupTargets.find((group) => group.id === value);
                    setCreateForm((current) => ({
                      ...current,
                      targetType: "group",
                      targetId: value,
                      targetName: selectedGroup?.name ?? "",
                      selectedMemberIds: [],
                    }));
                  }}
                  options={groupTargets.map((group) => ({ value: group.id, label: group.name }))}
                  placeholder="Select group"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-medium">Members *</label>
                  <span className="text-xs text-[#7d8ba9]">{createForm.selectedMemberIds.length} selected</span>
                </div>
                {groupMembersQuery.isLoading ? (
                  <p className="text-sm text-[#7d8ba9]">Loading group members...</p>
                ) : null}
                {!groupMembersQuery.isLoading && !createForm.targetId ? (
                  <p className="text-sm text-[#7d8ba9]">Select a group first.</p>
                ) : null}
                {!groupMembersQuery.isLoading && createForm.targetId && (groupMembersQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-[#7d8ba9]">No members found for this group.</p>
                ) : null}
                {(groupMembersQuery.data ?? []).length > 0 ? (
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-[#e2e9f5] bg-white p-3">
                    {(groupMembersQuery.data ?? []).map((member) => (
                      <Checkbox
                        key={member.id}
                        checked={createForm.selectedMemberIds.includes(member.id)}
                        label={member.name}
                        onChange={(event) => {
                          const checked = event.currentTarget.checked;
                          setCreateForm((current) => ({
                            ...current,
                            selectedMemberIds: checked
                              ? [...new Set([...current.selectedMemberIds, member.id])]
                              : current.selectedMemberIds.filter((id) => id !== member.id),
                          }));
                        }}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <ReportTargetSelector
              targetType={createForm.targetType}
              targetId={createForm.targetId}
              targetName={createForm.targetName}
              groupTargets={groupTargets}
              memberTargets={memberTargets}
              clubTarget={clubTarget}
              onTargetTypeChange={(targetType) => {
                if (targetType === "club" && clubTarget) {
                  setCreateForm((current) => ({
                    ...current,
                    targetType,
                    targetId: clubTarget.id,
                    targetName: clubTarget.name,
                  }));
                  return;
                }

                setCreateForm((current) => ({
                  ...current,
                  targetType,
                  targetId: "",
                  targetName: "",
                }));
              }}
              onTargetChange={(targetId, targetName) => {
                setCreateForm((current) => ({
                  ...current,
                  targetId,
                  targetName,
                }));
              }}
            />
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createReportMutation.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingReport)}
        title="Delete report"
        message={`Delete "${deletingReport?.title ?? "this report"}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => setDeletingReport(null)}
        onConfirm={() => {
          if (!deletingReport) return;
          deleteReportMutation.mutate(deletingReport.id);
        }}
      />
    </div>
  );
};
