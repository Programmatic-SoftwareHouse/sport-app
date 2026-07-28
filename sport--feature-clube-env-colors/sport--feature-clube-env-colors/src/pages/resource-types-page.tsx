import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, Folder, FolderOpen, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import type { ResourceTypeRecord, ResourceTypeRequest } from "@/services/api/swagger-contract";
import { resourcesService } from "@/services/resources.service";

// ─── Helpers ─────────────────────────────────────────────────────────────────

type ResourceTypeOption = { value: string; label: string };

const flattenResourceTypeTree = (
  nodes: ResourceTypeRecord[],
  depth = 0,
): ResourceTypeOption[] =>
  nodes.flatMap((node) => {
    const prefix = depth > 0 ? `${"  ".repeat(depth)}` : "";
    const label = `${prefix}${node.name?.trim() || node.id}`;
    const current: ResourceTypeOption = { value: node.id, label };
    const children = flattenResourceTypeTree(node.children ?? [], depth + 1);
    return [current, ...children];
  });

const flattenResourceTypeRecords = (nodes: ResourceTypeRecord[]): ResourceTypeRecord[] =>
  nodes.flatMap((node) => [node, ...flattenResourceTypeRecords(node.children ?? [])]);

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const resourceTypeFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  slug: z.string().max(100, "Slug is too long").optional(),
  parentId: z.string().optional(),
  isActive: z.boolean(),
  sortOrder: z.string().optional(),
});

type ResourceTypeFormValues = z.infer<typeof resourceTypeFormSchema>;

const defaultResourceTypeFormValues: ResourceTypeFormValues = {
  name: "",
  slug: "",
  parentId: "",
  isActive: true,
  sortOrder: "",
};

// ─── Tree Node ────────────────────────────────────────────────────────────────

type TreeNodeCallbacks = {
  onEdit: (record: ResourceTypeRecord) => void;
  onDelete: (record: ResourceTypeRecord) => void;
  onAddChild: (parentId: string) => void;
};

const ResourceTypeTreeNode = ({
  node,
  depth,
  callbacks,
}: {
  node: ResourceTypeRecord;
  depth: number;
  callbacks: TreeNodeCallbacks;
}) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = (node.children ?? []).length > 0;
  const indentPx = depth * 24;

  return (
    <div>
      <div
        className="group flex items-center gap-2 border-b border-[#f0f3fb] px-4 py-2.5 transition-colors hover:bg-[#fafbff]"
        style={{ paddingLeft: `${indentPx + 16}px` }}
      >
        <button
          type="button"
          onClick={() => hasChildren && setExpanded((v) => !v)}
          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-[#8896b3] transition-colors ${hasChildren ? "hover:bg-[#eef3ff] hover:text-[var(--color-primary)]" : "cursor-default opacity-0"}`}
          tabIndex={hasChildren ? 0 : -1}
        >
          <ChevronRight
            className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded && hasChildren ? "rotate-90" : ""}`}
          />
        </button>

        {hasChildren ? (
          expanded ? (
            <FolderOpen className="h-4 w-4 flex-shrink-0 text-[var(--color-primary)] opacity-70" />
          ) : (
            <Folder className="h-4 w-4 flex-shrink-0 text-[var(--color-primary)] opacity-70" />
          )
        ) : (
          <Tag className="h-4 w-4 flex-shrink-0 text-[#8896b3]" />
        )}

        <span className={`flex-1 text-sm font-medium ${depth === 0 ? "text-[#2d3a56]" : "text-[#56617c]"}`}>
          {node.name ?? node.id}
        </span>

        {node.slug && (
          <span className="hidden rounded bg-[#eef3ff] px-2 py-0.5 text-xs text-[#56617c] sm:inline">{node.slug}</span>
        )}

        <span className="hidden sm:block">
          {node.isActive === false ? (
            <Badge variant="danger">Inactive</Badge>
          ) : (
            <Badge variant="success">Active</Badge>
          )}
        </span>

        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            onClick={() => callbacks.onAddChild(node.id)}
            className="rounded p-1 text-[#8896b3] hover:bg-[#eef3ff] hover:text-[var(--color-primary)]"
            title="Add child type"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => callbacks.onEdit(node)}
            className="rounded p-1 text-[#8896b3] hover:bg-[#eef3ff] hover:text-[var(--color-primary)]"
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => callbacks.onDelete(node)}
            className="rounded p-1 text-[#8896b3] hover:bg-[#fde8ea] hover:text-[var(--color-secondary)]"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {hasChildren &&
        expanded &&
        (node.children ?? []).map((child) => (
          <ResourceTypeTreeNode key={child.id} node={child} depth={depth + 1} callbacks={callbacks} />
        ))}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ResourceTypesPage = () => {
  usePageTitle("Resource Types");
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ResourceTypeRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResourceTypeRecord | null>(null);

  const createForm = useForm<ResourceTypeFormValues>({
    resolver: zodResolver(resourceTypeFormSchema),
    defaultValues: defaultResourceTypeFormValues,
  });
  const editForm = useForm<ResourceTypeFormValues>({
    resolver: zodResolver(resourceTypeFormSchema),
    defaultValues: defaultResourceTypeFormValues,
  });

  const resourceTypesQuery = useQuery({
    queryKey: ["resource-types"],
    queryFn: () => resourcesService.getResourceTypes(),
  });

  const resourceTypeOptions = useMemo(
    () => [
      { value: "", label: "None (top-level)" },
      ...flattenResourceTypeTree(resourceTypesQuery.data?.data ?? []),
    ],
    [resourceTypesQuery.data],
  );

  const createMutation = useMutation({
    mutationFn: (payload: ResourceTypeRequest) => resourcesService.createResourceType(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resource-types"] });
      setIsCreateOpen(false);
      createForm.reset(defaultResourceTypeFormValues);
      pushToast("Resource type created.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ResourceTypeRequest }) =>
      resourcesService.updateResourceType(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resource-types"] });
      setEditTarget(null);
      pushToast("Resource type updated.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => resourcesService.deleteResourceType(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resource-types"] });
      setDeleteTarget(null);
      pushToast("Resource type deleted.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const buildPayload = (values: ResourceTypeFormValues): ResourceTypeRequest => ({
    name: values.name.trim(),
    slug: values.slug?.trim() || null,
    parentId: values.parentId || null,
    isActive: values.isActive,
    sortOrder: values.sortOrder?.trim() ? Number(values.sortOrder) : null,
  });

  const handleCreate = createForm.handleSubmit((values) => {
    createMutation.mutate(buildPayload(values));
  });

  const handleUpdate = editForm.handleSubmit((values) => {
    if (!editTarget) return;
    updateMutation.mutate({ id: editTarget.id, payload: buildPayload(values) });
  });

  const openEdit = (rt: ResourceTypeRecord) => {
    setEditTarget(rt);
    editForm.reset({
      name: rt.name ?? "",
      slug: rt.slug ?? "",
      parentId: rt.parentId ?? "",
      isActive: rt.isActive ?? true,
      sortOrder: rt.sortOrder != null ? String(rt.sortOrder) : "",
    });
  };

  const openAddChild = (parentId: string) => {
    createForm.reset({ ...defaultResourceTypeFormValues, parentId });
    setIsCreateOpen(true);
  };

  const treeCallbacks: TreeNodeCallbacks = useMemo(
    () => ({ onEdit: openEdit, onDelete: setDeleteTarget, onAddChild: openAddChild }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const rootTypes = resourceTypesQuery.data?.data ?? [];
  const allTypeRecords = useMemo(() => flattenResourceTypeRecords(rootTypes), [rootTypes]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/resources")}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dde3f0] bg-white text-[#8896b3] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            title="Back to Resources"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-tertiary)]">Resource Types</h1>
            <p className="mt-0.5 text-sm text-[#7482a3]">
              {allTypeRecords.length === 0
                ? "No types yet. Create one to start adding resources."
                : `${allTypeRecords.length} type${allTypeRecords.length !== 1 ? "s" : ""} configured.`}
            </p>
          </div>
        </div>
        <Button
          onClick={() => {
            createForm.reset(defaultResourceTypeFormValues);
            setIsCreateOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add Resource Type
        </Button>
      </div>

      {resourceTypesQuery.isLoading && <PageLoader />}

      {resourceTypesQuery.isError && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{resourceTypesQuery.error?.message}</p>
      )}

      {!resourceTypesQuery.isLoading && rootTypes.length === 0 && (
        <EmptyState
          title="No resource types"
          description="Resource types categorise your resources (e.g. Court, Pitch, Room). Add one to get started."
          actionLabel="Add Resource Type"
          onAction={() => {
            createForm.reset(defaultResourceTypeFormValues);
            setIsCreateOpen(true);
          }}
        />
      )}

      {rootTypes.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#dde3f0] bg-white">
          <div className="border-b border-[#eef1f8] bg-[#f7f9ff] px-4 py-2.5">
            <span className="ml-[53px] text-xs font-semibold uppercase tracking-wide text-[#7b8baa]">Name</span>
          </div>
          {rootTypes.map((node) => (
            <ResourceTypeTreeNode key={node.id} node={node} depth={0} callbacks={treeCallbacks} />
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add Resource Type">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Name *</label>
            <Input {...createForm.register("name")} placeholder="e.g. Court" />
            {createForm.formState.errors.name && (
              <p className="mt-1 text-xs text-red-500">{createForm.formState.errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Slug</label>
            <Input {...createForm.register("slug")} placeholder="e.g. court" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Parent Type</label>
            <Select
              options={resourceTypeOptions}
              value={createForm.watch("parentId") ?? ""}
              onChange={(v) => createForm.setValue("parentId", v)}
              placeholder="None (top-level)"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Sort Order</label>
            <Input {...createForm.register("sortOrder")} type="number" min="0" placeholder="e.g. 1" />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2d3a56]">
            <Checkbox
              checked={createForm.watch("isActive")}
              onChange={(e) => createForm.setValue("isActive", (e.target as HTMLInputElement).checked)}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Resource Type">
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Name *</label>
            <Input {...editForm.register("name")} placeholder="e.g. Court" />
            {editForm.formState.errors.name && (
              <p className="mt-1 text-xs text-red-500">{editForm.formState.errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Slug</label>
            <Input {...editForm.register("slug")} placeholder="e.g. court" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Parent Type</label>
            <Select
              options={resourceTypeOptions.filter((o) => o.value !== (editTarget?.id ?? ""))}
              value={editForm.watch("parentId") ?? ""}
              onChange={(v) => editForm.setValue("parentId", v)}
              placeholder="None (top-level)"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Sort Order</label>
            <Input {...editForm.register("sortOrder")} type="number" min="0" placeholder="e.g. 1" />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2d3a56]">
            <Checkbox
              checked={editForm.watch("isActive")}
              onChange={(e) => editForm.setValue("isActive", (e.target as HTMLInputElement).checked)}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Resource Type"
        message={`Are you sure you want to delete "${deleteTarget?.name ?? "this resource type"}"? This action cannot be undone.`}
        confirmText={deleteMutation.isPending ? "Deleting..." : "Delete"}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
