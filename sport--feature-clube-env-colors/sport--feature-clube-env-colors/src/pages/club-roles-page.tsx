import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useSessionStore } from "@/app/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import {
  domainRolesService,
  type DomainFeature,
  type DomainRole,
} from "@/services/domain-roles.service";

// ── Feature manager modal (full-screen) ──────────────────────────────────────

type FeatureManagerModalProps = {
  role: DomainRole | null;
  clubId: string;
  allRoleIds: string[];
  isOpen: boolean;
  onClose: () => void;
};

const FeatureManagerModal = ({
  role,
  clubId,
  allRoleIds,
  isOpen,
  onClose,
}: FeatureManagerModalProps) => {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);

  // Tier 1 — features currently assigned to this role (always works).
  const assignedQuery = useQuery({
    queryKey: ["domain-role-features", "assigned", role?.id, clubId],
    queryFn: () => domainRolesService.getRoleFeatures(role!.id, clubId),
    enabled: isOpen && Boolean(role),
  });

  // Tier 2 — dedicated catalog endpoint (fixed parser handles nested formats).
  const catalogQuery = useQuery({
    queryKey: ["domain-role-features", "catalog", clubId],
    queryFn: () => domainRolesService.getAllFeatures(clubId),
    enabled: isOpen,
  });

  // Tier 3 — aggregate from every role in the club (guaranteed to contain
  // the complete feature set; only fires when tier 2 returns nothing).
  const needsAggregate =
    !catalogQuery.isLoading && (catalogQuery.data?.length ?? 0) === 0;

  const aggregateQuery = useQuery({
    queryKey: ["domain-role-features", "aggregate", clubId, allRoleIds],
    queryFn: () => domainRolesService.aggregateFeaturesFromRoles(clubId, allRoleIds),
    enabled: isOpen && needsAggregate && allRoleIds.length > 0,
  });

  useEffect(() => {
    if (isOpen && assignedQuery.data) {
      setSelectedIds(new Set(assignedQuery.data.map((f) => f.id)));
      setDirty(false);
    }
  }, [isOpen, assignedQuery.data]);

  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      setDirty(false);
    }
  }, [isOpen]);

  const saveFeaturesMutation = useMutation({
    mutationFn: () =>
      domainRolesService.setRoleFeatures(role!.id, clubId, [...selectedIds]),
    onSuccess: (response) => {
      pushToast(response?.message ?? "Features updated.", "success");
      void queryClient.invalidateQueries({
        queryKey: ["domain-role-features", "assigned", role?.id],
      });
      onClose();
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const toggle = (featureId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(featureId)) next.delete(featureId);
      else next.add(featureId);
      return next;
    });
    setDirty(true);
  };

  // Pick the richest source available (tier 2 → tier 3 → tier 1 assigned).
  const catalogFeatures = catalogQuery.data ?? [];
  const aggregateFeatures = aggregateQuery.data ?? [];
  const assignedFeatures = assignedQuery.data ?? [];

  const allFeatures: DomainFeature[] =
    catalogFeatures.length > 0
      ? catalogFeatures
      : aggregateFeatures.length > 0
        ? aggregateFeatures
        : assignedFeatures;

  const isLoading =
    assignedQuery.isLoading ||
    catalogQuery.isLoading ||
    (needsAggregate && aggregateQuery.isLoading);

  const filteredFeatures = search.trim()
    ? allFeatures.filter(
        (f) =>
          f.name.toLowerCase().includes(search.toLowerCase()) ||
          f.description?.toLowerCase().includes(search.toLowerCase()),
      )
    : allFeatures;

  const enableAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredFeatures.forEach((f) => next.add(f.id));
      return next;
    });
    setDirty(true);
  };

  const disableAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredFeatures.forEach((f) => next.delete(f.id));
      return next;
    });
    setDirty(true);
  };

  if (!role) return null;

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-[#0a0a0a80] backdrop-blur-sm" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          {/* ── Header ── */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
            <div>
              <DialogTitle className="text-base font-semibold text-gray-900">
                {role.name} — features
              </DialogTitle>
              {!isLoading && (
                <p className="mt-0.5 text-xs text-gray-400">
                  {selectedIds.size} of {allFeatures.length} enabled
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="w-52"
              />
              <Button
                disabled={!dirty || saveFeaturesMutation.isPending}
                isLoading={saveFeaturesMutation.isPending}
                onClick={() => saveFeaturesMutation.mutate()}
              >
                Save
              </Button>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* ── Body ── */}
          <div className="flex-1 overflow-y-auto p-6">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-400">
                <Loader2 size={24} className="animate-spin" />
                <p className="text-sm">Loading features…</p>
              </div>
            ) : allFeatures.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <p className="text-sm font-medium text-gray-700">No features found</p>
                <p className="text-xs text-gray-400">No features are available for this club.</p>
              </div>
            ) : (
              <>
                {/* ── Toolbar ── */}
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs text-gray-400">
                    {filteredFeatures.length === allFeatures.length
                      ? `${allFeatures.length} features`
                      : `${filteredFeatures.length} of ${allFeatures.length}`}
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      className="text-xs text-gray-500 underline-offset-2 hover:underline"
                      onClick={enableAll}
                    >
                      Enable all
                    </button>
                    <button
                      className="text-xs text-gray-500 underline-offset-2 hover:underline"
                      onClick={disableAll}
                    >
                      Disable all
                    </button>
                  </div>
                </div>

                {/* ── Feature grid ── */}
                {filteredFeatures.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-400">
                    No features match "{search}".
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredFeatures.map((feature) => {
                      const checked = selectedIds.has(feature.id);
                      return (
                        <label
                          key={feature.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-all",
                            checked
                              ? "border-[var(--color-primary)]/40 bg-[var(--color-primary)]/5"
                              : "border-gray-200 bg-white hover:border-gray-300",
                          )}
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]"
                            checked={checked}
                            onChange={() => toggle(feature.id)}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium leading-snug text-gray-800">
                              {feature.name}
                            </p>
                            {feature.description && (
                              <p className="mt-0.5 text-xs leading-relaxed text-gray-400">
                                {feature.description}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── Sticky footer ── */}
          {dirty && (
            <div className="flex shrink-0 items-center justify-between border-t border-gray-100 bg-gray-50 px-6 py-3">
              <p className="text-sm text-gray-500">
                <span className="font-semibold text-gray-900">{selectedIds.size}</span>{" "}
                feature{selectedIds.size !== 1 ? "s" : ""} enabled
              </p>
              <Button
                isLoading={saveFeaturesMutation.isPending}
                onClick={() => saveFeaturesMutation.mutate()}
              >
                Save changes
              </Button>
            </div>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
};

// ── Role card ─────────────────────────────────────────────────────────────────

type RoleCardProps = {
  role: DomainRole;
  onEdit: (role: DomainRole) => void;
  onDelete: (role: DomainRole) => void;
  onManageFeatures: (role: DomainRole) => void;
  onRestoreDefaults: (role: DomainRole) => void;
  isRestoringDefaults: boolean;
};

const RoleCard = ({
  role,
  onEdit,
  onDelete,
  onManageFeatures,
  onRestoreDefaults,
  isRestoringDefaults,
}: RoleCardProps) => (
  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 transition-shadow hover:shadow-sm">
    <Shield size={15} className="shrink-0 text-gray-400" />

    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-gray-900">{role.name}</p>
        {!role.isActive && (
          <span className="rounded-full border border-gray-200 px-2 py-0.5 text-[11px] text-gray-400">
            Inactive
          </span>
        )}
        {role.isDefault && (
          <span className="rounded-full border border-gray-200 px-2 py-0.5 text-[11px] text-gray-400">
            Default
          </span>
        )}
      </div>
      {role.displayName && role.displayName !== role.name && (
        <p className="mt-0.5 text-xs text-gray-400">{role.displayName}</p>
      )}
    </div>

    <div className="flex items-center gap-1">
      <button
        onClick={() => onManageFeatures(role)}
        className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:border-gray-400 hover:text-gray-800"
      >
        <SlidersHorizontal size={12} />
        Features
      </button>

      <button
        title="Edit role"
        onClick={() => onEdit(role)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
      >
        <Pencil size={14} />
      </button>

      {role.isDefault && (
        <button
          title="Restore defaults"
          disabled={isRestoringDefaults}
          onClick={() => onRestoreDefaults(role)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
        >
          {isRestoringDefaults ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <RotateCcw size={14} />
          )}
        </button>
      )}

      <button
        title="Delete role"
        onClick={() => onDelete(role)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={14} />
      </button>
    </div>
  </div>
);

// ── Create / Edit modal ───────────────────────────────────────────────────────

type RoleFormModalProps = {
  isOpen: boolean;
  onClose: () => void;
  editTarget: DomainRole | null;
  clubId: string;
  onSuccess: () => void;
};

const RoleFormModal = ({ isOpen, onClose, editTarget, clubId, onSuccess }: RoleFormModalProps) => {
  const { pushToast } = useToast();
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const nameError = name.trim().length > 0 && name.trim().length < 2 ? "Name must be at least 2 characters." : null;

  useEffect(() => {
    if (isOpen) {
      setName(editTarget?.name ?? "");
      setIsActive(editTarget?.isActive ?? true);
    }
  }, [isOpen, editTarget]);

  const createMutation = useMutation({
    mutationFn: () =>
      domainRolesService.createRole({ clubId, name: name.trim(), isActive }),
    onSuccess: (response) => {
      pushToast(response?.message ?? "Role created.", "success");
      onSuccess();
      onClose();
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      domainRolesService.updateRole(editTarget!.id, { clubId, name: name.trim(), isActive }),
    onSuccess: (response) => {
      pushToast(response?.message ?? "Role updated.", "success");
      onSuccess();
      onClose();
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;
  const canSubmit = name.trim().length >= 2 && !nameError;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    if (editTarget) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editTarget ? "Edit role" : "Create role"}
      description={
        editTarget
          ? `Update the "${editTarget.name}" role.`
          : "Add a new domain role to this club."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--color-tertiary)]">
            Role name <span className="text-[var(--color-secondary)]">*</span>
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Coach, Analyst, Parent"
            maxLength={100}
            autoFocus
          />
          {nameError && (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{nameError}</p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e2e9f5] p-3 transition-colors hover:bg-[#f8faff]">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--color-primary)]"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <div>
            <p className="text-sm font-medium text-[var(--color-tertiary)]">Active role</p>
            <p className="text-xs text-[#7d8ba9]">
              Inactive roles cannot be assigned to members.
            </p>
          </div>
        </label>

        <div className="flex justify-end gap-3 pt-1">
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSubmit} isLoading={isPending}>
            {editTarget ? "Save changes" : "Create role"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// ── Page ─────────────────────────────────────────────────────────────────────

export const ClubRolesPage = () => {
  usePageTitle("Club Roles");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<DomainRole | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DomainRole | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<DomainRole | null>(null);
  const [featureTarget, setFeatureTarget] = useState<DomainRole | null>(null);
  const [showInactive, setShowInactive] = useState(true);

  const rolesQuery = useQuery({
    queryKey: ["domain-roles", selectedClubId, showInactive],
    queryFn: () => domainRolesService.getRoles(selectedClubId!, !showInactive),
    enabled: Boolean(selectedClubId),
  });
  const roles = rolesQuery.data ?? [];

  const invalidateRoles = () => {
    void queryClient.invalidateQueries({ queryKey: ["domain-roles", selectedClubId] });
  };

  const deleteMutation = useMutation({
    mutationFn: (role: DomainRole) => domainRolesService.deleteRole(role.id, selectedClubId!),
    onSuccess: (response) => {
      pushToast(response?.message ?? "Role deleted.", "success");
      setDeleteTarget(null);
      invalidateRoles();
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
      setDeleteTarget(null);
    },
  });

  const syncDefaultsMutation = useMutation({
    mutationFn: () => domainRolesService.syncDefaults(),
    onSuccess: (response) => {
      pushToast(response?.message ?? "Default roles synced.", "success");
      invalidateRoles();
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const restoreDefaultsMutation = useMutation({
    mutationFn: (role: DomainRole) =>
      domainRolesService.restoreDefaults(role.id, selectedClubId!),
    onSuccess: (response) => {
      pushToast(response?.message ?? "Role restored to defaults.", "success");
      setRestoreTarget(null);
      invalidateRoles();
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
      setRestoreTarget(null);
    },
  });

  const openCreate = () => {
    setEditTarget(null);
    setFormModalOpen(true);
  };

  const openEdit = (role: DomainRole) => {
    setEditTarget(role);
    setFormModalOpen(true);
  };

  if (!selectedClubId) {
    return (
      <EmptyState
        title="Select a club first"
        description="Choose a club from the sidebar to manage its domain roles."
      />
    );
  }

  if (rolesQuery.isLoading) return <PageLoader label="Loading club roles…" />;
  if (rolesQuery.isError) {
    return (
      <EmptyState
        title="Could not load roles"
        description="Please verify your permissions and try again."
      />
    );
  }

  const activeCount = roles.filter((r) => r.isActive).length;
  const inactiveCount = roles.filter((r) => !r.isActive).length;
  const defaultCount = roles.filter((r) => r.isDefault).length;

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Roles</h1>
          <p className="mt-0.5 text-sm text-gray-400">
            {roles.length} role{roles.length !== 1 ? "s" : ""}
            {activeCount > 0 && ` · ${activeCount} active`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            title="Sync defaults"
            disabled={syncDefaultsMutation.isPending}
            onClick={() => syncDefaultsMutation.mutate()}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-colors hover:border-gray-400 hover:text-gray-700 disabled:opacity-50"
          >
            {syncDefaultsMutation.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <RefreshCw size={14} />
            )}
          </button>
          <Button onClick={openCreate}>
            <Plus size={14} />
            New role
          </Button>
        </div>
      </div>

      {/* ── Filter row ── */}
      <div className="flex items-center justify-end">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-500">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--color-primary)]"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Show inactive
        </label>
      </div>

      {/* ── Role list ── */}
      {roles.length === 0 ? (
        <EmptyState
          title="No roles found"
          description={
            showInactive
              ? "Create your first domain role using the button above."
              : "All roles are inactive. Enable \"Show inactive\" to see them."
          }
        />
      ) : (
        <div className="space-y-3">
          {roles.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onManageFeatures={setFeatureTarget}
              onRestoreDefaults={setRestoreTarget}
              isRestoringDefaults={
                restoreDefaultsMutation.isPending && restoreTarget?.id === role.id
              }
            />
          ))}
        </div>
      )}

      {/* ── Feature manager modal ── */}
      <FeatureManagerModal
        role={featureTarget}
        clubId={selectedClubId}
        allRoleIds={roles.map((r) => r.id)}
        isOpen={Boolean(featureTarget)}
        onClose={() => setFeatureTarget(null)}
      />

      {/* ── Create / Edit modal ── */}
      <RoleFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditTarget(null);
        }}
        editTarget={editTarget}
        clubId={selectedClubId}
        onSuccess={invalidateRoles}
      />

      {/* ── Confirm restore defaults ── */}
      <ConfirmDialog
        isOpen={Boolean(restoreTarget)}
        title="Restore role defaults"
        message={`Reset "${restoreTarget?.name ?? "this role"}" to its default settings? Any custom configuration will be overwritten.`}
        confirmText="Restore"
        cancelText="Cancel"
        onConfirm={() => {
          if (restoreTarget) restoreDefaultsMutation.mutate(restoreTarget);
        }}
        onCancel={() => setRestoreTarget(null)}
      />

      {/* ── Confirm delete ── */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete role"
        message={`Delete "${deleteTarget?.name ?? "this role"}"? This cannot be undone and may affect members currently holding this role.`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
