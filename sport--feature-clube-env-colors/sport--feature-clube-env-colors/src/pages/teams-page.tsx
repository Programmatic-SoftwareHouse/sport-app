import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Shield, Trash2, UsersRound, X } from "lucide-react";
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
import type { TeamCreateRequest, TeamRecord, TeamUpdateRequest } from "@/services/api/swagger-contract";
import { groupsService } from "@/services/groups.service";
import { teamsService } from "@/services/teams.service";

type TeamFormState = {
  name: string;
  description: string;
  groupId: string;
  isActive: boolean;
};

const emptyTeamForm = (): TeamFormState => ({
  name: "",
  description: "",
  groupId: "",
  isActive: true,
});

const matchesQuery = (team: TeamRecord, query: string) => {
  const q = query.toLowerCase();
  if ((team.name ?? "").toLowerCase().includes(q)) return true;
  if ((team.description ?? "").toLowerCase().includes(q)) return true;
  if ((team.group?.name ?? "").toLowerCase().includes(q)) return true;
  return false;
};

export const TeamsPage = () => {
  usePageTitle("Teams");

  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const [search, setSearch] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamRecord | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<TeamRecord | null>(null);
  const [createForm, setCreateForm] = useState<TeamFormState>(emptyTeamForm);
  const [editForm, setEditForm] = useState<TeamFormState>(emptyTeamForm);

  const groupsQuery = useQuery({
    queryKey: ["groups", "teams-form", selectedSportId],
    queryFn: () => groupsService.getGroups({ sportId: selectedSportId ?? undefined }),
    enabled: Boolean(selectedSportId),
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "manage", selectedSportId, selectedClubId],
    queryFn: () => teamsService.getTeams(),
    enabled: Boolean(selectedSportId && selectedClubId),
  });

  const groups = groupsQuery.data?.data ?? [];
  const teams = teamsQuery.data?.data ?? [];

  const scopedTeams = useMemo(
    () =>
      teams.filter((team) => {
        if (selectedSportId && team.sport?.id && team.sport.id !== selectedSportId) return false;
        if (selectedClubId && team.club?.id && team.club.id !== selectedClubId) return false;
        return true;
      }),
    [selectedClubId, selectedSportId, teams],
  );

  const groupOptions = useMemo(
    () =>
      groups.map((group) => ({
        value: group.id,
        label: group.name?.trim() || group.id,
      })),
    [groups],
  );

  const groupNameById = useMemo(
    () =>
      new Map(
        groups.map((group) => [group.id, group.name?.trim() || group.id] as const),
      ),
    [groups],
  );

  const filteredTeams = useMemo(() => {
    if (!search.trim()) return scopedTeams;
    return scopedTeams.filter((team) => matchesQuery(team, search));
  }, [scopedTeams, search]);

  const createTeamMutation = useMutation({
    mutationFn: (payload: TeamCreateRequest) => teamsService.createTeam(payload),
    onSuccess: (res) => {
      pushToast(res.message ?? "Team created.", "success");
      setIsCreateModalOpen(false);
      setCreateForm(emptyTeamForm());
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const updateTeamMutation = useMutation({
    mutationFn: ({ teamId, payload }: { teamId: string; payload: TeamUpdateRequest }) =>
      teamsService.updateTeam(teamId, payload),
    onSuccess: (res) => {
      pushToast(res.message ?? "Team updated.", "success");
      setEditingTeam(null);
      setEditForm(emptyTeamForm());
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const deleteTeamMutation = useMutation({
    mutationFn: (teamId: string) => teamsService.deleteTeam(teamId),
    onSuccess: (res) => {
      pushToast(res.message ?? "Team deleted.", "success");
      setDeletingTeam(null);
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const openCreate = () => {
    setCreateForm((current) => ({
      ...emptyTeamForm(),
      groupId: current.groupId || groupOptions[0]?.value || "",
    }));
    setIsCreateModalOpen(true);
  };

  const openEdit = (team: TeamRecord) => {
    setEditingTeam(team);
    setEditForm({
      name: team.name ?? "",
      description: team.description ?? "",
      groupId: team.group?.id ?? "",
      isActive: team.isActive ?? true,
    });
  };

  const handleCreate = () => {
    const name = createForm.name.trim();
    const groupId = createForm.groupId.trim();
    if (!name) {
      pushToast("Team name is required.", "error");
      return;
    }
    if (!groupId) {
      pushToast("Select a group for this team.", "error");
      return;
    }
    createTeamMutation.mutate({
      name,
      description: createForm.description.trim() || null,
      groupId,
    });
  };

  const handleUpdate = () => {
    if (!editingTeam) return;
    const name = editForm.name.trim();
    if (!name) {
      pushToast("Team name is required.", "error");
      return;
    }
    updateTeamMutation.mutate({
      teamId: editingTeam.id,
      payload: {
        name,
        description: editForm.description.trim() || null,
        isActive: editForm.isActive,
      },
    });
  };

  if (!selectedClubId) {
    return <EmptyState title="No club selected" description="Choose a club from the sidebar before managing teams." />;
  }

  if (!selectedSportId) {
    return <EmptyState title="No sport selected" description="Pick a sport in the sidebar to manage teams." />;
  }

  if (teamsQuery.isLoading) return <PageLoader label="Loading teams..." />;

  if (teamsQuery.isError) {
    return <EmptyState title="Could not load teams" description="Check your connection and try again." />;
  }

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Teams</h1>
            <p className="mt-0.5 text-sm text-[#8aabcf]">Create and manage teams for the selected sport.</p>
          </div>
          <Button
            variant="outline"
            className="border-white/35 bg-white/10 text-white hover:bg-white/20"
            onClick={openCreate}
            disabled={groupOptions.length === 0}
          >
            <Plus size={14} />
            New team
          </Button>
        </div>
      </div>

      {scopedTeams.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9aabb0]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams..."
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
            <span className="font-semibold text-[var(--color-tertiary)]">{scopedTeams.length}</span> team{scopedTeams.length !== 1 ? "s" : ""}
          </div>
        </div>
      )}

      {groupOptions.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#c8d8ef] bg-[#f8faff] py-12">
          <Shield size={24} className="text-[#5a72b0]" />
          <div className="text-center">
            <p className="text-base font-semibold text-[var(--color-tertiary)]">No groups available</p>
            <p className="mt-1 text-sm text-[#7d8ba9]">Create a group first before adding teams.</p>
          </div>
        </div>
      ) : scopedTeams.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#c8d8ef] bg-[#f8faff] py-12">
          <UsersRound size={24} className="text-[#5a72b0]" />
          <div className="text-center">
            <p className="text-base font-semibold text-[var(--color-tertiary)]">No teams yet</p>
            <p className="mt-1 text-sm text-[#7d8ba9]">Add your first team for this sport.</p>
          </div>
          <Button onClick={openCreate}>
            <Plus size={14} />
            Create first team
          </Button>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#e0e8f4] bg-[#f8faff] py-12">
          <Search size={20} className="text-[#9aabb0]" />
          <p className="text-sm text-[#7d8ba9]">
            No teams match <span className="font-medium text-[#3a4e80]">"{search}"</span>
          </p>
          <button type="button" onClick={() => setSearch("")} className="text-xs font-medium text-[var(--color-primary)] hover:underline">
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredTeams.map((team) => (
            <div key={team.id} className="rounded-2xl border border-[#dce4f4] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-[var(--color-tertiary)]">{team.name}</p>
                  <p className="mt-0.5 text-sm text-[#7d8ba9]">{team.description?.trim() || "No description provided."}</p>
                </div>
                <Badge variant={team.isActive === false ? "danger" : "success"}>
                  {team.isActive === false ? "Inactive" : "Active"}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#6f82a6]">
                <span className="rounded-full bg-[#edf2ff] px-2.5 py-1">Group: {team.group?.name ?? groupNameById.get(team.group?.id ?? "") ?? "-"}</span>
                <span className="rounded-full bg-[#f0f4fb] px-2.5 py-1">Sport: {team.sport?.name ?? "-"}</span>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Button variant="outline" onClick={() => openEdit(team)}>Edit</Button>
                <Button variant="danger" onClick={() => setDeletingTeam(team)}>
                  <Trash2 size={14} />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="New team"
        description="Add a team to one of this sport's groups."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleCreate();
          }}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">Name</label>
            <Input
              autoFocus
              placeholder="e.g. Senior Team A"
              value={createForm.name}
              onChange={(e) => setCreateForm((current) => ({ ...current, name: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">
              Description <span className="font-normal text-[#9aabb0]">(optional)</span>
            </label>
            <Textarea
              rows={2}
              className="min-h-0"
              placeholder="Short description..."
              value={createForm.description}
              onChange={(e) => setCreateForm((current) => ({ ...current, description: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">Group</label>
            <Select
              options={groupOptions}
              value={createForm.groupId}
              onChange={(value) => setCreateForm((current) => ({ ...current, groupId: value }))}
              placeholder="Select a group"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createTeamMutation.isPending}>Create team</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editingTeam)}
        onClose={() => setEditingTeam(null)}
        title="Edit team"
        description={editingTeam ? `Editing "${editingTeam.name}"` : undefined}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleUpdate();
          }}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#2d3a5a]">Name</label>
            <Input
              autoFocus
              value={editForm.name}
              onChange={(e) => setEditForm((current) => ({ ...current, name: e.target.value }))}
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
              onChange={(e) => setEditForm((current) => ({ ...current, description: e.target.value }))}
            />
          </div>

          <label className="flex cursor-pointer select-none items-center gap-2.5 rounded-xl border border-[#e8edf8] p-3 text-sm transition-colors hover:bg-[#f7f9fe]">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-[var(--color-primary)]"
              checked={editForm.isActive}
              onChange={(e) => setEditForm((current) => ({ ...current, isActive: e.target.checked }))}
            />
            <span className="font-medium text-[#2d3a5a]">Team is active</span>
          </label>

          <div className="rounded-xl border border-[#edf1fb] bg-[#f8faff] px-3 py-2 text-xs text-[#6d7c9b]">
            Group: {groupNameById.get(editForm.groupId) ?? editingTeam?.group?.name ?? "-"} (group cannot be changed here)
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setEditingTeam(null)}>Cancel</Button>
            <Button type="submit" isLoading={updateTeamMutation.isPending}>Save changes</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deletingTeam)}
        onClose={() => setDeletingTeam(null)}
        title="Delete team"
        description={deletingTeam ? `Delete "${deletingTeam.name}"?` : undefined}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5e6a86]">This action cannot be undone.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeletingTeam(null)}>Cancel</Button>
            <Button
              type="button"
              variant="danger"
              isLoading={deleteTeamMutation.isPending}
              onClick={() => deletingTeam && deleteTeamMutation.mutate(deletingTeam.id)}
            >
              Delete team
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
