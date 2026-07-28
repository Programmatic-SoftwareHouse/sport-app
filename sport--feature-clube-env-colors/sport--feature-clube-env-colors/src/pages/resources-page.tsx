import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import type {
  ClubResourceCreateRequest,
  ClubResourceRecord,
  ClubResourceUpdateRequest,
  ResourceTypeRecord,
} from "@/services/api/swagger-contract";
import { resourcesService } from "@/services/resources.service";

// ─── Helpers ─────────────────────────────────────────────────────────────────

type ResourceTypeOption = { value: string; label: string };

const getLeafResourceTypes = (nodes: ResourceTypeRecord[]): ResourceTypeOption[] =>
  nodes.flatMap((node) => {
    const hasChildren = (node.children ?? []).length > 0;
    if (!hasChildren) return [{ value: node.id, label: node.name?.trim() || node.id }];
    return getLeafResourceTypes(node.children ?? []);
  });

// ─── Zod Schemas ─────────────────────────────────────────────────────────────

const resourceFormSchema = z.object({
  resourceTypeId: z.string().min(1, "Resource type is required"),
  name: z.string().max(100, "Name is too long").optional(),
  description: z.string().max(500, "Description is too long").optional(),
  location: z.string().max(200, "Location is too long").optional(),
  capacity: z.string().optional(),
  colorHex: z.string().optional(),
  isActive: z.boolean(),
});

type ResourceFormValues = z.infer<typeof resourceFormSchema>;

const defaultResourceFormValues: ResourceFormValues = {
  resourceTypeId: "",
  name: "",
  description: "",
  location: "",
  capacity: "",
  colorHex: "",
  isActive: true,
};

const parseNullableInt = (value: string | undefined): number | null => {
  if (!value?.trim()) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) || parsed < 0 ? null : Math.floor(parsed);
};

// ─── Resources Tab ───────────────────────────────────────────────────────────

const ResourcesTab = ({ clubId }: { clubId: string }) => {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ClubResourceRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClubResourceRecord | null>(null);

  const createForm = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: defaultResourceFormValues,
  });
  const editForm = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: defaultResourceFormValues,
  });

  const resourceTypesQuery = useQuery({
    queryKey: ["resource-types"],
    queryFn: () => resourcesService.getResourceTypes(),
  });

  const resourcesQuery = useQuery({
    queryKey: ["resources", clubId, showInactive],
    queryFn: () => resourcesService.getResources(clubId, showInactive),
    enabled: Boolean(clubId),
  });

  const resourceTypeOptions = useMemo(
    () => getLeafResourceTypes(resourceTypesQuery.data?.data ?? []),
    [resourceTypesQuery.data],
  );

  const filteredResources = useMemo(() => {
    const items = resourcesQuery.data?.data ?? [];
    if (!searchQuery.trim()) return items;
    const q = searchQuery.trim().toLowerCase();
    return items.filter(
      (r) =>
        r.name?.toLowerCase().includes(q) ||
        r.location?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q),
    );
  }, [resourcesQuery.data, searchQuery]);

  const createMutation = useMutation({
    mutationFn: (payload: ClubResourceCreateRequest) => resourcesService.createResource(clubId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resources", clubId] });
      setIsCreateOpen(false);
      createForm.reset(defaultResourceFormValues);
      pushToast("Resource created successfully.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ resourceId, payload }: { resourceId: string; payload: ClubResourceUpdateRequest }) =>
      resourcesService.updateResource(clubId, resourceId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resources", clubId] });
      setEditTarget(null);
      pushToast("Resource updated successfully.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (resourceId: string) => resourcesService.deleteResource(clubId, resourceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["resources", clubId] });
      setDeleteTarget(null);
      pushToast("Resource deleted.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const handleCreate = createForm.handleSubmit((values) => {
    createMutation.mutate({
      resourceTypeId: values.resourceTypeId,
      name: values.name?.trim() || null,
      description: values.description?.trim() || null,
      location: values.location?.trim() || null,
      capacity: parseNullableInt(values.capacity),
      colorHex: values.colorHex?.trim() || null,
      isActive: values.isActive,
    });
  });

  const handleUpdate = editForm.handleSubmit((values) => {
    if (!editTarget) return;
    updateMutation.mutate({
      resourceId: editTarget.id,
      payload: {
        resourceTypeId: values.resourceTypeId || null,
        name: values.name?.trim() || null,
        description: values.description?.trim() || null,
        location: values.location?.trim() || null,
        capacity: parseNullableInt(values.capacity),
        colorHex: values.colorHex?.trim() || null,
        isActive: values.isActive,
      },
    });
  });

  const openEdit = (resource: ClubResourceRecord) => {
    setEditTarget(resource);
    editForm.reset({
      resourceTypeId: resource.resourceTypeId ?? "",
      name: resource.name ?? "",
      description: resource.description ?? "",
      location: resource.location ?? "",
      capacity: resource.capacity != null ? String(resource.capacity) : "",
      colorHex: resource.colorHex ?? "",
      isActive: resource.isActive ?? true,
    });
  };

  const hasNoResourceTypes =
    !resourceTypesQuery.isLoading && !resourceTypesQuery.isError && resourceTypeOptions.length === 0;

  if (resourcesQuery.isLoading) return <PageLoader />;

  if (hasNoResourceTypes) {
    return (
      <EmptyState
        title="No resource types configured"
        description="You need at least one resource type before adding resources."
        actionLabel="Manage Resource Types"
        onAction={() => navigate("/resources/resource-types")}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8896b3]" />
          <input
            type="text"
            placeholder="Search resources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-[#dde3f0] bg-white py-2 pl-9 pr-3 text-sm text-[#2d3a56] placeholder-[#8896b3] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#56617c]">
            <Checkbox
              checked={showInactive}
              onChange={(e) => setShowInactive((e.target as HTMLInputElement).checked)}
            />
            Show inactive
          </label>
          <Button onClick={() => { createForm.reset(defaultResourceFormValues); setIsCreateOpen(true); }}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Resource
          </Button>
        </div>
      </div>

      {resourcesQuery.isError && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{resourcesQuery.error?.message}</p>
      )}

      {filteredResources.length === 0 && !resourcesQuery.isLoading && (
        <EmptyState
          title="No resources found"
          description={searchQuery ? "Try a different search term." : "Add your first resource to get started."}
        />
      )}

      {filteredResources.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#dde3f0] bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#eef1f8] bg-[#f7f9ff] text-left text-xs font-semibold uppercase tracking-wide text-[#7b8baa]">
                <th className="px-4 py-3">Name</th>
                <th className="hidden px-4 py-3 sm:table-cell">Type</th>
                <th className="hidden px-4 py-3 md:table-cell">Location</th>
                <th className="hidden px-4 py-3 lg:table-cell">Capacity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3fb]">
              {filteredResources.map((resource) => (
                <tr key={resource.id} className="transition-colors hover:bg-[#fafbff]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {resource.colorHex && (
                        <span
                          className="inline-block h-3 w-3 flex-shrink-0 rounded-full"
                          style={{ backgroundColor: resource.colorHex }}
                        />
                      )}
                      <span className="font-medium text-[#2d3a56]">{resource.name ?? "—"}</span>
                    </div>
                    {resource.description && (
                      <p className="mt-0.5 max-w-[200px] truncate text-xs text-[#8896b3]">{resource.description}</p>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-[#56617c] sm:table-cell">
                    {resource.resourceType?.name ?? resource.resourceTypeId ?? "—"}
                  </td>
                  <td className="hidden px-4 py-3 text-[#56617c] md:table-cell">{resource.location ?? "—"}</td>
                  <td className="hidden px-4 py-3 text-[#56617c] lg:table-cell">
                    {resource.capacity != null ? (
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {resource.capacity}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {resource.isActive === false ? (
                      <Badge variant="danger">Inactive</Badge>
                    ) : (
                      <Badge variant="success">Active</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(resource)}
                        className="rounded-lg p-1.5 text-[#8896b3] transition-colors hover:bg-[#eef3ff] hover:text-[var(--color-primary)]"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(resource)}
                        className="rounded-lg p-1.5 text-[#8896b3] transition-colors hover:bg-[#fde8ea] hover:text-[var(--color-secondary)]"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add Resource">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Resource Type *</label>
            <SearchableSelect
              options={resourceTypeOptions}
              value={createForm.watch("resourceTypeId")}
              onChange={(v) => createForm.setValue("resourceTypeId", v)}
              placeholder="Search type..."
            />
            {createForm.formState.errors.resourceTypeId && (
              <p className="mt-1 text-xs text-red-500">{createForm.formState.errors.resourceTypeId.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Name</label>
            <Input {...createForm.register("name")} placeholder="e.g. Court A" />
            {createForm.formState.errors.name && (
              <p className="mt-1 text-xs text-red-500">{createForm.formState.errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Description</label>
            <Textarea {...createForm.register("description")} placeholder="Optional description" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Location</label>
              <Input {...createForm.register("location")} placeholder="e.g. Building B" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Capacity</label>
              <Input {...createForm.register("capacity")} type="number" min="0" placeholder="e.g. 20" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                {...createForm.register("colorHex")}
                className="h-9 w-12 cursor-pointer rounded border border-[#dde3f0] p-0.5"
              />
              <Input {...createForm.register("colorHex")} placeholder="#3b82f6" className="flex-1" />
            </div>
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
      <Modal isOpen={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Resource">
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Resource Type *</label>
            <SearchableSelect
              options={resourceTypeOptions}
              value={editForm.watch("resourceTypeId")}
              onChange={(v) => editForm.setValue("resourceTypeId", v)}
              placeholder="Search type..."
            />
            {editForm.formState.errors.resourceTypeId && (
              <p className="mt-1 text-xs text-red-500">{editForm.formState.errors.resourceTypeId.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Name</label>
            <Input {...editForm.register("name")} placeholder="e.g. Court A" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Description</label>
            <Textarea {...editForm.register("description")} placeholder="Optional description" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Location</label>
              <Input {...editForm.register("location")} placeholder="e.g. Building B" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Capacity</label>
              <Input {...editForm.register("capacity")} type="number" min="0" placeholder="e.g. 20" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                {...editForm.register("colorHex")}
                className="h-9 w-12 cursor-pointer rounded border border-[#dde3f0] p-0.5"
              />
              <Input {...editForm.register("colorHex")} placeholder="#3b82f6" className="flex-1" />
            </div>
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
        title="Delete Resource"
        message={`Are you sure you want to delete "${deleteTarget?.name ?? "this resource"}"? This action cannot be undone.`}
        confirmText={deleteMutation.isPending ? "Deleting..." : "Delete"}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

// ─── Page ────────────────────────────────────────────────────────────────────

export const ResourcesPage = () => {
  usePageTitle("Resources");
  const navigate = useNavigate();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-tertiary)]">Resources</h1>
          <p className="mt-1 text-sm text-[#7482a3]">Manage club resources.</p>
        </div>
        <Button variant="outline" onClick={() => navigate("/resources/resource-types")}>
          <Layers className="mr-1.5 h-4 w-4" />
          Manage Resource Types
        </Button>
      </div>

      {selectedClubId ? (
        <ResourcesTab clubId={selectedClubId} />
      ) : (
        <EmptyState title="No club selected" description="Select a club to manage resources." />
      )}
    </div>
  );
};
