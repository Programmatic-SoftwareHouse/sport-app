import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Pencil, Plus, Shield, Trash2, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import type { TournamentCreateRequest, TournamentFormat, TournamentStatus, TournamentUpdateRequest } from "@/services/api/swagger-contract";
import { tournamentsService } from "@/services/tournaments.service";

const tournamentFormatOptions: { value: TournamentFormat; label: string }[] = [
  { value: "League", label: "League" },
  { value: "SingleElimination", label: "Single elimination" },
  { value: "DoubleElimination", label: "Double elimination" },
  { value: "GroupPlusKnockout", label: "Group + knockout" },
];

const tournamentStatusOptions: { value: TournamentStatus; label: string }[] = [
  { value: "Draft", label: "Draft" },
  { value: "Active", label: "Active" },
  { value: "Completed", label: "Completed" },
  { value: "Cancelled", label: "Cancelled" },
];

const createTournamentSchema = z.object({
  name: z.string().trim().min(2, "Tournament name is required").max(120, "Name is too long"),
  season: z.string().trim().max(50, "Season is too long").optional(),
  format: z.enum(["League", "SingleElimination", "DoubleElimination", "GroupPlusKnockout"]),
});

const updateTournamentSchema = z.object({
  name: z.string().trim().min(2, "Tournament name is required").max(120, "Name is too long"),
  season: z.string().trim().max(50, "Season is too long").optional(),
  status: z.enum(["Draft", "Active", "Completed", "Cancelled"]),
});

type CreateTournamentFormValues = z.infer<typeof createTournamentSchema>;
type UpdateTournamentFormValues = z.infer<typeof updateTournamentSchema>;

type TournamentRow = {
  id: string;
  name: string;
  season: string | null;
  format: string | null;
  status: string | null;
  createdAt: string | undefined;
  updatedAt: string | undefined;
};

const toTournamentRows = (value: unknown): TournamentRow[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item !== "object" || item === null) return null;
      const record = item as Record<string, unknown>;
      if (typeof record.id !== "string") return null;
      return {
        id: record.id,
        name: typeof record.name === "string" && record.name.trim() ? record.name : "Untitled tournament",
        season: typeof record.season === "string" ? record.season : null,
        format: typeof record.format === "string" ? record.format : null,
        status: typeof record.status === "string" ? record.status : null,
        createdAt: typeof record.createdAt === "string" ? record.createdAt : undefined,
        updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
};

const formatDate = (value?: string) => {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

const statusPillClass: Record<string, string> = {
  Draft: "bg-[#f3f5fb] text-[#63718d]",
  Active: "bg-emerald-50 text-emerald-600",
  Completed: "bg-[#e8f0ff] text-[var(--color-primary)]",
  Cancelled: "bg-[#fff1f3] text-[var(--color-secondary)]",
};

export const TournamentsPage = () => {
  usePageTitle("Tournaments");
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TournamentRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TournamentRow | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");

  const createForm = useForm<CreateTournamentFormValues>({
    resolver: zodResolver(createTournamentSchema),
    defaultValues: {
      name: "",
      season: "",
      format: "League",
    },
  });

  const updateForm = useForm<UpdateTournamentFormValues>({
    resolver: zodResolver(updateTournamentSchema),
    defaultValues: {
      name: "",
      season: "",
      status: "Draft",
    },
  });

  const tournamentsQuery = useQuery({
    queryKey: ["tournaments", "list", selectedClubId],
    queryFn: () => tournamentsService.getTournaments(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const createTournamentMutation = useMutation({
    mutationFn: (values: CreateTournamentFormValues) => {
      const payload: TournamentCreateRequest = {
        name: values.name.trim(),
        season: values.season?.trim() || null,
        format: values.format,
      };
      return tournamentsService.createTournament(selectedClubId!, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Tournament created successfully", "success");
      setIsCreateModalOpen(false);
      createForm.reset({ name: "", season: "", format: "League" });
      void queryClient.invalidateQueries({ queryKey: ["tournaments", "list", selectedClubId] });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });

  const updateTournamentMutation = useMutation({
    mutationFn: (values: UpdateTournamentFormValues) => {
      const payload: TournamentUpdateRequest = {
        name: values.name.trim(),
        season: values.season?.trim() || null,
        status: values.status,
      };
      return tournamentsService.updateTournament(selectedClubId!, editTarget!.id, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Tournament updated successfully", "success");
      setEditTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["tournaments", "list", selectedClubId] });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });

  const deleteTournamentMutation = useMutation({
    mutationFn: (tournamentId: string) => tournamentsService.deleteTournament(selectedClubId!, tournamentId),
    onSuccess: (response) => {
      pushToast(response.message ?? "Tournament deleted successfully", "success");
      setDeleteTarget(null);
      setDeleteConfirmInput("");
      void queryClient.invalidateQueries({ queryKey: ["tournaments", "list", selectedClubId] });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });

  const tournaments = useMemo(() => toTournamentRows(tournamentsQuery.data?.data), [tournamentsQuery.data?.data]);

  if (!selectedClubId) {
    return (
      <EmptyState
        title="No active club selected"
        description="Select a club workspace before managing tournaments."
        actionLabel="Open clubs"
        onAction={() => navigate("/clubs")}
      />
    );
  }

  if (tournamentsQuery.isLoading) return <PageLoader label="Loading tournaments..." />;

  if (tournamentsQuery.isError) {
    return (
      <EmptyState
        title="Could not load tournaments"
        description="Please verify tournament permissions for this club and try again."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Tournaments</h1>
            <p className="mt-1 text-sm text-[#8aabcf]">
              Manage tournaments for club <span className="font-mono">#{selectedClubId.slice(0, 8)}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              className="gap-2 bg-[var(--color-secondary)] text-white hover:bg-[#be1727]"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <Plus size={14} />
              Create tournament
            </Button>
            <Link to="/clubs">
              <Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                <Shield size={14} />
                Clubs
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {tournaments.length === 0 ? (
        <EmptyState
          title="No tournaments yet"
          description="Create your first tournament for this club to start managing stages, groups, rounds, and standings."
          actionLabel="Create tournament"
          onAction={() => setIsCreateModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {tournaments.map((tournament) => (
            <div key={tournament.id} className="rounded-2xl border border-[#e2e9f5] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Trophy size={15} className="text-[var(--color-secondary)]" />
                    <h3 className="truncate text-base font-bold text-[var(--color-tertiary)]">{tournament.name}</h3>
                  </div>
                  <p className="mt-1 text-xs text-[#8898b8]">ID: {tournament.id}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    statusPillClass[tournament.status ?? ""] ?? "bg-[#f3f5fb] text-[#63718d]"
                  }`}
                >
                  {tournament.status ?? "Unknown"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#f7f9ff] px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#9aaac4]">Format</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--color-tertiary)]">{tournament.format ?? "N/A"}</p>
                </div>
                <div className="rounded-xl bg-[#f7f9ff] px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#9aaac4]">Season</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--color-tertiary)]">{tournament.season ?? "N/A"}</p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 text-xs text-[#8c9bb8]">
                <CalendarDays size={12} />
                <span>Created: {formatDate(tournament.createdAt)}</span>
                <span>•</span>
                <span>Updated: {formatDate(tournament.updatedAt)}</span>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#edf1fb] pt-4">
                <Button
                  variant="outline"
                  className="gap-1"
                  onClick={() => {
                    setEditTarget(tournament);
                    updateForm.reset({
                      name: tournament.name,
                      season: tournament.season ?? "",
                      status:
                        tournament.status === "Draft" ||
                        tournament.status === "Active" ||
                        tournament.status === "Completed" ||
                        tournament.status === "Cancelled"
                          ? tournament.status
                          : "Draft",
                    });
                  }}
                >
                  <Pencil size={13} />
                  Edit
                </Button>
                <Button
                  variant="danger"
                  className="gap-1"
                  onClick={() => {
                    setDeleteTarget(tournament);
                    setDeleteConfirmInput("");
                  }}
                >
                  <Trash2 size={13} />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          if (createTournamentMutation.isPending) return;
          setIsCreateModalOpen(false);
        }}
        title="Create tournament"
        description="Create a tournament in the currently selected club."
      >
        <form className="space-y-3" onSubmit={createForm.handleSubmit((values) => createTournamentMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <Input {...createForm.register("name")} />
            {createForm.formState.errors.name ? (
              <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.name.message}</p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Season</label>
            <Input placeholder="2025/2026" {...createForm.register("season")} />
            {createForm.formState.errors.season ? (
              <p className="mt-1 text-xs text-[var(--color-secondary)]">{createForm.formState.errors.season.message}</p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Format</label>
            <Select
              options={tournamentFormatOptions}
              value={createForm.watch("format")}
              onChange={(value) => createForm.setValue("format", value as TournamentFormat, { shouldValidate: true })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} disabled={createTournamentMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createTournamentMutation.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => {
          if (updateTournamentMutation.isPending) return;
          setEditTarget(null);
        }}
        title="Edit tournament"
        description={editTarget ? `Update ${editTarget.name}` : "Update tournament details"}
      >
        <form className="space-y-3" onSubmit={updateForm.handleSubmit((values) => updateTournamentMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <Input {...updateForm.register("name")} />
            {updateForm.formState.errors.name ? (
              <p className="mt-1 text-xs text-[var(--color-secondary)]">{updateForm.formState.errors.name.message}</p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Season</label>
            <Input {...updateForm.register("season")} />
            {updateForm.formState.errors.season ? (
              <p className="mt-1 text-xs text-[var(--color-secondary)]">{updateForm.formState.errors.season.message}</p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Status</label>
            <Select
              options={tournamentStatusOptions}
              value={updateForm.watch("status")}
              onChange={(value) => updateForm.setValue("status", value as TournamentStatus, { shouldValidate: true })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)} disabled={updateTournamentMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateTournamentMutation.isPending}>
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (deleteTournamentMutation.isPending) return;
          setDeleteTarget(null);
          setDeleteConfirmInput("");
        }}
        title="Delete tournament"
        description={deleteTarget ? `Type "${deleteTarget.name}" to confirm deletion.` : undefined}
      >
        {deleteTarget ? (
          <div className="space-y-3">
            <p className="text-sm text-[#5e6a86]">
              This action cannot be undone. Tournament stages, rounds, slots, and standings linked to this tournament may be removed.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium">Confirm tournament name</label>
              <Input
                value={deleteConfirmInput}
                onChange={(event) => setDeleteConfirmInput(event.target.value)}
                placeholder={deleteTarget.name}
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmInput("");
                }}
                disabled={deleteTournamentMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={deleteTournamentMutation.isPending}
                disabled={deleteConfirmInput.trim() !== deleteTarget.name}
                onClick={() => deleteTournamentMutation.mutate(deleteTarget.id)}
              >
                Delete tournament
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
