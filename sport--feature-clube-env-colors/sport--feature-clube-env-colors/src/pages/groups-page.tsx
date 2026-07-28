import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Layers, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useSessionStore } from "@/app/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import type { GroupCreateRequest, GroupRecord, GroupUpdateRequest } from "@/services/api/swagger-contract";
import { groupsService } from "@/services/groups.service";

// ─── Types ────────────────────────────────────────────────────────────────────

type GroupFormState = {
  name: string;
  description: string;
  parentGroupId: string;
  isActive: boolean;
};

const emptyForm = (): GroupFormState => ({ name: "", description: "", parentGroupId: "", isActive: true });

// ─── Helpers ──────────────────────────────────────────────────────────────────

const flattenGroupTree = (
  groups: GroupRecord[],
  depth = 0,
): Array<{ group: GroupRecord; depth: number }> =>
  groups.flatMap((g) => [{ group: g, depth }, ...flattenGroupTree(g.subGroups ?? [], depth + 1)]);

const countDescendants = (group: GroupRecord): number =>
  (group.subGroups ?? []).reduce((sum, child) => sum + 1 + countDescendants(child), 0);

const matchesQuery = (group: GroupRecord, q: string): boolean => {
  const lower = q.toLowerCase();
  if ((group.name ?? "").toLowerCase().includes(lower)) return true;
  if ((group.description ?? "").toLowerCase().includes(lower)) return true;
  return (group.subGroups ?? []).some((child) => matchesQuery(child, q));
};

// ─── Sub-group row ─────────────────────────────────────────────────────────────

type SubGroupRowProps = {
  group: GroupRecord;
  depth: number;
  onEdit: (g: GroupRecord) => void;
  onDelete: (g: GroupRecord) => void;
  onAddChild: (parentId: string) => void;
};

const SubGroupRow = ({ group, depth, onEdit, onDelete, onAddChild }: SubGroupRowProps) => {
  const [open, setOpen] = useState(true);
  const hasChildren = (group.subGroups?.length ?? 0) > 0;

  return (
    <div>
      <div
        className="group/row flex items-center gap-2 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#f0f4fe]"
        style={{ paddingLeft: `${(depth - 1) * 20 + 12}px` }}
      >
        {/* Expand toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors",
            hasChildren ? "text-[#7b8baa] hover:text-[#3a4e80]" : "cursor-default text-transparent",
          )}
        >
          <ChevronDown size={13} className={cn("transition-transform duration-150", open && hasChildren ? "" : "-rotate-90")} />
        </button>

        {/* Accent dot */}
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: depth === 1 ? "#93a8d8" : "#bcc8e4" }}
        />

        {/* Text */}
        <div className="min-w-0 flex-1">
          <span className="text-sm font-medium text-[#2a3a5e]">{group.name?.trim() || group.id}</span>
          {group.description && (
            <span className="ml-2 text-xs text-[#9aabb0]">{group.description}</span>
          )}
        </div>

        {/* Badges + actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {hasChildren && (
            <span className="rounded-full bg-[#eef1fb] px-2 py-0.5 text-[10px] font-medium text-[#5a72b0]">
              {group.subGroups!.length}
            </span>
          )}
          <Badge variant={group.isActive === false ? "danger" : "success"}>
            {group.isActive === false ? "Inactive" : "Active"}
          </Badge>

          {/* Hover actions */}
          <div className="ml-1 flex items-center gap-1 opacity-0 transition-opacity group-hover/row:opacity-100">
            <button
              type="button"
              title="Add sub-group"
              onClick={() => onAddChild(group.id)}
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[#7b8baa] transition-colors hover:bg-[#e0eaff] hover:text-[var(--color-primary)]"
            >
              <Plus size={12} />
            </button>
            <button
              type="button"
              title="Edit"
              onClick={() => onEdit(group)}
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[#7b8baa] transition-colors hover:bg-[#e0eaff] hover:text-[var(--color-tertiary)]"
            >
              <Pencil size={11} />
            </button>
            <button
              type="button"
              title="Delete"
              onClick={() => onDelete(group)}
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[#b09090] transition-colors hover:bg-red-50 hover:text-red-500"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>
      </div>

      {hasChildren && open && (
        <div>
          {group.subGroups!.map((child) => (
            <SubGroupRow
              key={child.id}
              group={child}
              depth={depth + 1}
              onEdit={onEdit}
              onDelete={onDelete}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Root group card ──────────────────────────────────────────────────────────

type RootCardProps = {
  group: GroupRecord;
  onEdit: (g: GroupRecord) => void;
  onDelete: (g: GroupRecord) => void;
  onAddChild: (parentId: string) => void;
};

const RootCard = ({ group, onEdit, onDelete, onAddChild }: RootCardProps) => {
  const [open, setOpen] = useState(true);
  const hasChildren = (group.subGroups?.length ?? 0) > 0;
  const total = countDescendants(group);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dde4f5] bg-white shadow-sm">
      {/* Card header */}
      <div className="group/card flex items-center gap-3 px-5 py-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
            hasChildren
              ? "bg-[#eef1fb] text-[#5a72b0] hover:bg-[#dde6fa]"
              : "cursor-default bg-[#f4f6fc] text-[#c0cbe0]",
          )}
        >
          <ChevronDown
            size={15}
            className={cn("transition-transform duration-200", open && hasChildren ? "" : "-rotate-90")}
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[15px] font-semibold text-[var(--color-tertiary)]">{group.name?.trim() || group.id}</p>
            <Badge variant={group.isActive === false ? "danger" : "success"}>
              {group.isActive === false ? "Inactive" : "Active"}
            </Badge>
            {total > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-[#f0f4ff] px-2.5 py-0.5 text-xs font-medium text-[#5a72b0]">
                <Layers size={10} />
                {total} nested
              </span>
            )}
          </div>
          {group.description && (
            <p className="mt-0.5 text-sm text-[#8494b5]">{group.description}</p>
          )}
        </div>

        {/* Header actions */}
        <div className="flex shrink-0 items-center gap-1.5 opacity-0 transition-opacity group-hover/card:opacity-100">
          <button
            type="button"
            title="Add sub-group"
            onClick={() => onAddChild(group.id)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#dde8ff] bg-[#f5f8ff] text-[#5a72b0] transition-colors hover:border-[#b8cbff] hover:bg-[#e8f0ff] hover:text-[var(--color-primary)]"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            title="Edit"
            onClick={() => onEdit(group)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#dde8ff] bg-[#f5f8ff] text-[#5a72b0] transition-colors hover:border-[#b8cbff] hover:bg-[#e8f0ff] hover:text-[var(--color-tertiary)]"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={() => onDelete(group)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#f0dede] bg-[#fdf6f6] text-[#c07070] transition-colors hover:border-[#e0b0b0] hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Sub-groups */}
      {hasChildren && open && (
        <div className="border-t border-[#edf1fb] bg-[#fafbff] px-2 pb-2 pt-1">
          {group.subGroups!.map((child) => (
            <SubGroupRow
              key={child.id}
              group={child}
              depth={1}
              onEdit={onEdit}
              onDelete={onDelete}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const GroupsPage = () => {
  usePageTitle("Groups");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const [search, setSearch] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupRecord | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<GroupRecord | null>(null);
  const [createForm, setCreateForm] = useState<GroupFormState>(emptyForm);
  const [editForm, setEditForm] = useState<GroupFormState>(emptyForm);

  const groupsQuery = useQuery({
    queryKey: ["groups", "manage", selectedSportId],
    queryFn: () => groupsService.getGroups({ sportId: selectedSportId ?? undefined }),
    enabled: Boolean(selectedSportId),
  });

  const groups = groupsQuery.data?.data ?? [];

  const flatGroups = useMemo(() => flattenGroupTree(groups), [groups]);

  const parentGroupOptions = useMemo(
    () => [
      { label: "None (top-level)", value: "" },
      ...flatGroups.map(({ group, depth }) => ({
        label: `${"  ".repeat(depth)}${depth > 0 ? "↳ " : ""}${group.name?.trim() || group.id}`,
        value: group.id,
      })),
    ],
    [flatGroups],
  );

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return groups;
    return groups.filter((g) => matchesQuery(g, search));
  }, [groups, search]);

  const totalCount = flatGroups.length;

  const openCreate = (parentGroupId = "") => {
    setCreateForm({ ...emptyForm(), parentGroupId });
    setIsCreateModalOpen(true);
  };

  const openEdit = (group: GroupRecord) => {
    setEditingGroup(group);
    setEditForm({
      name: group.name ?? "",
      description: group.description ?? "",
      parentGroupId: group.parentGroupId ?? "",
      isActive: group.isActive ?? true,
    });
  };

  // ─── Mutations ──────────────────────────────────────────────────────────────

  const createGroupMutation = useMutation({
    mutationFn: (payload: GroupCreateRequest) => groupsService.createGroup(payload),
    onSuccess: (res) => {
      pushToast(res.message ?? "Group created.", "success");
      setIsCreateModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const updateGroupMutation = useMutation({
    mutationFn: ({ groupId, payload }: { groupId: string; payload: GroupUpdateRequest }) =>
      groupsService.updateGroup(groupId, payload),
    onSuccess: (res) => {
      pushToast(res.message ?? "Group updated.", "success");
      setEditingGroup(null);
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (groupId: string) => groupsService.deleteGroup(groupId),
    onSuccess: (res) => {
      pushToast(res.message ?? "Group deleted.", "success");
      setDeletingGroup(null);
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  // ─── Guards ─────────────────────────────────────────────────────────────────

  if (!selectedClubId) {
    return <EmptyState title="No club selected" description="Choose a club from the sidebar before managing groups." />;
  }

  if (!selectedSportId) {
    return <EmptyState title="No sport selected" description="Pick a sport in the sidebar to load and manage its groups." />;
  }

  if (groupsQuery.isLoading) return <PageLoader label="Loading groups..." />;

  if (groupsQuery.isError) {
    return <EmptyState title="Could not load groups" description="Check your connection and selected sport, then try again." />;
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleCreate = () => {
    const name = createForm.name.trim();
    if (!name) { pushToast("Group name is required.", "error"); return; }
    createGroupMutation.mutate({
      name,
      description: createForm.description.trim() || null,
      sportId: selectedSportId,
      parentGroupId: createForm.parentGroupId.trim() || null,
    });
  };

  const handleUpdate = () => {
    if (!editingGroup) return;
    const name = editForm.name.trim();
    if (!name) { pushToast("Group name is required.", "error"); return; }
    updateGroupMutation.mutate({
      groupId: editingGroup.id,
      payload: {
        name,
        description: editForm.description.trim() || null,
        parentGroupId: editForm.parentGroupId.trim() || null,
        isActive: editForm.isActive,
      },
    });
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Groups</h1>
            <p className="mt-0.5 text-sm text-[#8aabcf]">Organise members and teams into a group hierarchy.</p>
          </div>
          <Button
            variant="outline"
            className="border-white/35 bg-white/10 text-white hover:bg-white/20"
            onClick={() => openCreate()}
          >
            <Plus size={14} />
            New group
          </Button>
        </div>
      </div>

      {/* ── Toolbar ── */}
      {totalCount > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9aabb0]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search groups…"
              className="h-10 w-full rounded-xl border border-[#d3daea] bg-white pl-9 pr-9 text-sm text-[#0a0a0a] placeholder:text-[#9aabb0] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[#00338d20]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9aabb0] hover:text-[#5a6a80]"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <div className="rounded-xl border border-[#e0e8f4] bg-white px-3.5 py-2 text-sm text-[#5a72a0]">
            <span className="font-semibold text-[var(--color-tertiary)]">{totalCount}</span> group{totalCount !== 1 ? "s" : ""}
          </div>
        </div>
      )}

      {/* ── Content ── */}
      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#c8d8ef] bg-[#f8faff] py-16">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef1fb]">
            <Layers size={24} className="text-[#5a72b0]" />
          </div>
          <div className="text-center">
            <p className="text-base font-semibold text-[var(--color-tertiary)]">No groups yet</p>
            <p className="mt-1 text-sm text-[#7d8ba9]">Create your first group to start organising this sport.</p>
          </div>
          <Button onClick={() => openCreate()}>
            <Plus size={14} />
            Create first group
          </Button>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#e0e8f4] bg-[#f8faff] py-12">
          <Search size={20} className="text-[#9aabb0]" />
          <p className="text-sm text-[#7d8ba9]">No groups match <span className="font-medium text-[#3a4e80]">"{search}"</span></p>
          <button type="button" onClick={() => setSearch("")} className="text-xs font-medium text-[var(--color-primary)] hover:underline">
            Clear search
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map((group) => (
            <RootCard
              key={group.id}
              group={group}
              onEdit={openEdit}
              onDelete={(g) => setDeletingGroup(g)}
              onAddChild={(parentId) => openCreate(parentId)}
            />
          ))}
        </div>
      )}

      {/* ── Create modal ── */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="New group"
        description="Add a group to this sport's hierarchy."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => { e.preventDefault(); handleCreate(); }}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">Name</label>
            <Input
              autoFocus
              placeholder="e.g. Under-17 Squad"
              value={createForm.name}
              onChange={(e) => setCreateForm((c) => ({ ...c, name: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">
              Description <span className="font-normal text-[#9aabb0]">(optional)</span>
            </label>
            <Textarea
              rows={2}
              className="min-h-0"
              placeholder="Short description…"
              value={createForm.description}
              onChange={(e) => setCreateForm((c) => ({ ...c, description: e.target.value }))}
            />
          </div>

          {flatGroups.length > 0 && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">
                Parent group <span className="font-normal text-[#9aabb0]">(optional)</span>
              </label>
              <Select
                options={parentGroupOptions}
                value={createForm.parentGroupId}
                onChange={(v) => setCreateForm((c) => ({ ...c, parentGroupId: v }))}
                placeholder="None — create as top-level"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createGroupMutation.isPending}>Create group</Button>
          </div>
        </form>
      </Modal>

      {/* ── Edit modal ── */}
      <Modal
        isOpen={Boolean(editingGroup)}
        onClose={() => setEditingGroup(null)}
        title="Edit group"
        description={editingGroup ? `Editing "${editingGroup.name ?? editingGroup.id}"` : undefined}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => { e.preventDefault(); handleUpdate(); }}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">Name</label>
            <Input
              autoFocus
              value={editForm.name}
              onChange={(e) => setEditForm((c) => ({ ...c, name: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">
              Description <span className="font-normal text-[#9aabb0]">(optional)</span>
            </label>
            <Textarea
              rows={2}
              className="min-h-0"
              value={editForm.description}
              onChange={(e) => setEditForm((c) => ({ ...c, description: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">
              Parent group <span className="font-normal text-[#9aabb0]">(optional)</span>
            </label>
            <Select
              options={parentGroupOptions.filter((o) => o.value !== editingGroup?.id)}
              value={editForm.parentGroupId}
              onChange={(v) => setEditForm((c) => ({ ...c, parentGroupId: v }))}
              placeholder="None — top-level"
            />
          </div>

          <label className="flex cursor-pointer select-none items-center gap-2.5 rounded-xl border border-[#e8edf8] p-3 text-sm transition-colors hover:bg-[#f7f9fe]">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-[var(--color-primary)]"
              checked={editForm.isActive}
              onChange={(e) => setEditForm((c) => ({ ...c, isActive: e.target.checked }))}
            />
            <span className="font-medium text-[#2d3a5a]">Group is active</span>
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setEditingGroup(null)}>Cancel</Button>
            <Button type="submit" isLoading={updateGroupMutation.isPending}>Save changes</Button>
          </div>
        </form>
      </Modal>

      {/* ── Delete modal ── */}
      <Modal
        isOpen={Boolean(deletingGroup)}
        onClose={() => setDeletingGroup(null)}
        title="Delete group"
        description={deletingGroup ? `Delete "${deletingGroup.name ?? deletingGroup.id}"?` : undefined}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5e6a86]">
            This permanently removes the group and all of its sub-groups. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeletingGroup(null)}>Cancel</Button>
            <Button
              type="button"
              variant="danger"
              isLoading={deleteGroupMutation.isPending}
              onClick={() => deletingGroup && deleteGroupMutation.mutate(deletingGroup.id)}
            >
              Delete group
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
