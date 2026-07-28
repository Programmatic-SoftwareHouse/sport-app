import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Copy,
  ExternalLink,
  FileText,
  LayoutList,
  Pencil,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { SearchInput } from "@/components/ui/search-input";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import type { ClubRegistrationFormRecord } from "@/services/api/swagger-contract";
import { clubLobbyService } from "@/services/club-lobby.service";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const relativeTime = (value?: string) => {
  if (!value) return null;
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return null;
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 14) return `${d}d ago`;
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const getFormStats = (form: ClubRegistrationFormRecord) => ({
  sectionCount:  form.sections?.length ?? 0,
  questionCount: form.sections?.reduce((a, s) => a + (s.questions?.length ?? 0), 0) ?? 0,
});

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ClubLobbyPage = () => {
  usePageTitle("Lobby");
  const { pushToast }  = useToast();
  const navigate       = useNavigate();
  const queryClient    = useQueryClient();
  const selectedClubId = useSessionStore((s) => s.selectedClubId);

  const [searchQuery,  setSearchQuery]  = useState("");
  const [deletingForm, setDeletingForm] = useState<ClubRegistrationFormRecord | null>(null);

  const lobbyQuery = useQuery({
    queryKey: ["club-lobby", "details", selectedClubId],
    queryFn:  () => clubLobbyService.getLobby(selectedClubId!),
    enabled:  Boolean(selectedClubId),
  });

  const formsQuery = useQuery({
    queryKey: ["club-lobby", "forms", selectedClubId],
    queryFn:  () => clubLobbyService.getForms(selectedClubId!),
    enabled:  Boolean(selectedClubId),
  });

  const sortedForms = useMemo(() => {
    const forms = formsQuery.data?.data ?? [];
    return [...forms].sort((a, b) => {
      const oa = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
      const ob = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
      return (a.title ?? "").localeCompare(b.title ?? "");
    });
  }, [formsQuery.data?.data]);

  const filteredForms = useMemo(() => {
    if (!searchQuery.trim()) return sortedForms;
    const q = searchQuery.toLowerCase();
    return sortedForms.filter(
      (f) =>
        f.title?.toLowerCase().includes(q) ||
        f.category?.toLowerCase().includes(q) ||
        f.description?.toLowerCase().includes(q),
    );
  }, [sortedForms, searchQuery]);

  const deleteFormMutation = useMutation({
    mutationFn: (formId: string) => clubLobbyService.deleteForm(selectedClubId!, formId),
    onSuccess: (response) => {
      pushToast(response.message ?? "Form deleted.", "success");
      setDeletingForm(null);
      void queryClient.invalidateQueries({ queryKey: ["club-lobby"] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const getPublicFormUrl = (formId: string) => {
    const base = typeof window !== "undefined" ? window.location.origin : "";
    return `${base}/public/clubs/${selectedClubId}/lobby/forms/${formId}`;
  };

  const copyPublicLink = async (formId: string) => {
    try {
      await navigator.clipboard.writeText(getPublicFormUrl(formId));
      pushToast("Link copied.", "success");
    } catch {
      pushToast("Could not copy link.", "error");
    }
  };

  if (!selectedClubId)
    return <EmptyState title="Select a club" description="Choose a club from the sidebar to manage lobby forms." />;
  if (lobbyQuery.isLoading || formsQuery.isLoading)
    return <PageLoader label="Loading lobby…" />;
  if (lobbyQuery.isError || formsQuery.isError)
    return <EmptyState title="Could not load lobby" description="Verify your lobby API access and try again." />;

  const lobby          = lobbyQuery.data?.data;
  const publishedCount = sortedForms.filter((f) => f.isPublished).length;
  const draftCount     = sortedForms.length - publishedCount;

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-gray-900">Lobby forms</h1>
            {lobby?.isEnabled === false && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                Lobby disabled
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-[13px] text-gray-500">
            <span className="flex items-center gap-1.5">
              <LayoutList size={13} className="text-gray-400" />
              {sortedForms.length} form{sortedForms.length !== 1 ? "s" : ""}
            </span>
            {publishedCount > 0 && (
              <span className="flex items-center gap-1.5">
                <Zap size={11} className="text-emerald-500" />
                {publishedCount} published
              </span>
            )}
            {draftCount > 0 && (
              <span className="text-gray-400">{draftCount} draft{draftCount !== 1 ? "s" : ""}</span>
            )}
          </div>
        </div>
        <Button onClick={() => navigate("/clubs/lobby/forms/new")} className="gap-2 shrink-0">
          <Plus size={14} />
          New form
        </Button>
      </div>

      {/* ── Form list ── */}
      {sortedForms.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-gray-200 py-20 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100">
            <FileText size={22} className="text-gray-400" />
          </div>
          <div>
            <p className="font-semibold text-gray-700">No forms yet</p>
            <p className="mt-1 text-sm text-gray-400">
              Create your first registration form to start collecting responses.
            </p>
          </div>
          <Button onClick={() => navigate("/clubs/lobby/forms/new")} className="gap-2 mt-1">
            <Plus size={14} /> Create form
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedForms.length > 3 && (
            <SearchInput
              placeholder="Search by title, category or description…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          )}

          {filteredForms.length === 0 ? (
            <EmptyState title="No results" description={`No forms match "${searchQuery}".`} />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {filteredForms.map((form) => {
                const { sectionCount, questionCount } = getFormStats(form);
                const updated = relativeTime(form.updatedAt);
                return (
                  <FormCard
                    key={form.id}
                    form={form}
                    sectionCount={sectionCount}
                    questionCount={questionCount}
                    updatedLabel={updated}
                    onEdit={() => navigate(`/clubs/lobby/forms/${form.id}/edit`)}
                    onDelete={() => setDeletingForm(form)}
                    onViewSubmissions={() => navigate(`/clubs/lobby/forms/${form.id}/submissions`)}
                    onCopyLink={() => void copyPublicLink(form.id!)}
                    onOpenPublic={() =>
                      window.open(getPublicFormUrl(form.id!), "_blank", "noopener,noreferrer")
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Delete confirm ── */}
      <Modal
        isOpen={Boolean(deletingForm)}
        onClose={() => setDeletingForm(null)}
        title="Delete this form?"
        description={deletingForm?.title ?? "This form will be permanently removed."}
      >
        <p className="text-sm text-gray-500">
          This removes the form and all its submissions. This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeletingForm(null)}>Cancel</Button>
          <Button
            variant="danger"
            isLoading={deleteFormMutation.isPending}
            onClick={() => { if (deletingForm) deleteFormMutation.mutate(deletingForm.id!); }}
          >
            Delete form
          </Button>
        </div>
      </Modal>

    </div>
  );
};

// ─── Form card ────────────────────────────────────────────────────────────────

type FormCardProps = {
  form: ClubRegistrationFormRecord;
  sectionCount: number;
  questionCount: number;
  updatedLabel: string | null;
  onEdit: () => void;
  onDelete: () => void;
  onViewSubmissions: () => void;
  onCopyLink: () => void;
  onOpenPublic: () => void;
};

const FormCard = ({
  form, sectionCount, questionCount, updatedLabel,
  onEdit, onDelete, onViewSubmissions, onCopyLink, onOpenPublic,
}: FormCardProps) => {
  const published = Boolean(form.isPublished);

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-white transition-shadow hover:shadow-md",
        published ? "border-gray-200" : "border-gray-200",
      )}
    >
      {/* Status accent strip */}
      <div
        className={cn(
          "h-0.5 w-full",
          published ? "bg-emerald-400" : "bg-amber-300",
        )}
      />

      {/* Card body */}
      <div className="flex flex-1 gap-4 p-5">
        {/* Cover image */}
        {form.imageUrl?.trim() ? (
          <div className="w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
            <img
              src={form.imageUrl}
              alt=""
              className="h-full w-full object-cover"
              onError={(e) => { (e.currentTarget as HTMLImageElement).parentElement!.style.display = "none"; }}
            />
          </div>
        ) : null}

        <div className="min-w-0 flex-1 space-y-2">
          {/* Title + badge row */}
          <div className="flex flex-wrap items-start gap-2">
            <p className="flex-1 font-semibold text-gray-900 leading-tight">
              {form.title?.trim() || "Untitled form"}
            </p>
            <span
              className={cn(
                "mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                published
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700",
              )}
            >
              {published ? "Published" : "Draft"}
            </span>
          </div>

          {/* Meta: category · sections · questions */}
          <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-gray-400">
            {form.category?.trim() && (
              <>
                <span className="font-medium text-gray-600">{form.category}</span>
                <span className="text-gray-300">·</span>
              </>
            )}
            <span>{sectionCount} section{sectionCount !== 1 ? "s" : ""}</span>
            <span className="text-gray-300">·</span>
            <span>{questionCount} question{questionCount !== 1 ? "s" : ""}</span>
            {updatedLabel && (
              <>
                <span className="text-gray-300">·</span>
                <span>{updatedLabel}</span>
              </>
            )}
          </p>

          {/* Description */}
          {form.description?.trim() && (
            <p className="line-clamp-2 text-[13px] leading-relaxed text-gray-500">
              {form.description}
            </p>
          )}
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-1 border-t border-gray-100 bg-gray-50/60 px-4 py-2.5">
        <button
          onClick={onViewSubmissions}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-gray-500 transition hover:bg-white hover:text-gray-900 hover:shadow-sm"
        >
          <FileText size={12} />
          Submissions
        </button>

        <div className="flex-1" />

        <button
          onClick={onCopyLink}
          title="Copy public link"
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-700 hover:shadow-sm"
        >
          <Copy size={13} />
        </button>
        <button
          onClick={onOpenPublic}
          title="Open public form"
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-700 hover:shadow-sm"
        >
          <ExternalLink size={13} />
        </button>
        <button
          onClick={onEdit}
          title="Edit form"
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-gray-500 transition hover:bg-white hover:text-gray-900 hover:shadow-sm"
        >
          <Pencil size={12} />
          Edit
        </button>
        <button
          onClick={onDelete}
          title="Delete form"
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};


