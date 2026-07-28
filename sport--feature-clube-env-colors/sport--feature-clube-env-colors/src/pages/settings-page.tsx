import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import jsPDF from "jspdf";
import {
  Bell,
  Building2,
  Copy,
  Check,
  Download,
  ExternalLink,
  ImageIcon,
  Layers,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Settings2,
  Share2,
  Shield,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { useToast } from "@/components/ui/toast";
import { env } from "@/lib/env";
import { writeClubLogoPath } from "@/lib/club-logo-preference";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";
import { sportsService } from "@/services/sports.service";
import { usePageTitle } from "@/hooks/use-page-title";
import type { CreateSportRequest, UpdateSportRequest } from "@/services/api/swagger-contract";
import type { ClubSportDetails } from "@/types/models";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const settingsSchema = z.object({
  clubName: z.string().min(2),
  timezone: z.string().min(1),
  notificationsEnabled: z.boolean(),
});

const inviteByEmailSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  firstName: z.string().min(1, "First name is required."),
  lastName: z.string().min(1, "Last name is required."),
});

const createSportSchema = z.object({
  name:        z.string().min(2, "Sport name is required").max(100),
  description: z.string().min(2, "Description is required").max(300),
  type:        z.string().min(2, "Type is required").max(50),
});

const updateSportSchema = z.object({
  name:        z.string().min(2, "Sport name is required").max(100),
  description: z.string().min(2, "Description is required").max(300),
  type:        z.string().min(2, "Type is required").max(50),
  isActive:    z.boolean(),
});

type SettingsFormValues    = z.infer<typeof settingsSchema>;
type InviteByEmailValues   = z.infer<typeof inviteByEmailSchema>;
type CreateSportFormValues = z.infer<typeof createSportSchema>;
type UpdateSportFormValues = z.infer<typeof updateSportSchema>;

// ─── Nav items ────────────────────────────────────────────────────────────────

type SectionId = "club" | "general" | "members" | "appearance";

const NAV_ITEMS: { id: SectionId; label: string; icon: React.ReactNode; description: string }[] = [
  { id: "club",       label: "Club",       icon: <Building2 size={16} />,  description: "Sports & club overview" },
  { id: "general",    label: "General",    icon: <Settings2 size={16} />,  description: "Name, timezone & notifications" },
  { id: "members",    label: "Members",    icon: <Users     size={16} />,  description: "Invite codes & email invites" },
  { id: "appearance", label: "Appearance", icon: <ImageIcon size={16} />,  description: "Club logo & branding" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "?";
};

// ─── Sport row ────────────────────────────────────────────────────────────────

type SportRowProps = {
  sport: ClubSportDetails;
  onEdit: (s: ClubSportDetails) => void;
  onDelete: (s: ClubSportDetails) => void;
};

const SportRow = ({ sport, onEdit, onDelete }: SportRowProps) => (
  <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white px-4 py-3.5 shadow-sm transition-shadow hover:shadow-md">
    <div className={cn(
      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold",
      sport.isActive ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-400",
    )}>
      {getInitials(sport.name)}
    </div>

    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[14px] font-semibold text-gray-900">{sport.name}</p>
        <span className={cn(
          "rounded-full px-2 py-0.5 text-[11px] font-medium",
          sport.isActive
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60"
            : "border border-gray-200 text-gray-400",
        )}>
          {sport.isActive ? "Active" : "Inactive"}
        </span>
      </div>
      {sport.description?.trim() && (
        <p className="mt-0.5 truncate text-[12px] text-gray-400">{sport.description}</p>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[12px] text-gray-400">
        <span><span className="font-semibold text-gray-600">{sport.members.length}</span> members</span>
        <span><span className="font-semibold text-gray-600">{sport.roles.length}</span> roles</span>
        <span><span className="font-semibold text-gray-600">{sport.groups.length}</span> groups</span>
      </div>
    </div>

    <div className="flex shrink-0 items-center gap-1">
      <button
        onClick={() => onEdit(sport)}
        className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
      >
        <Pencil size={12} />
        Edit
      </button>
      <button
        onClick={() => onDelete(sport)}
        className="flex items-center gap-1.5 rounded-lg border border-red-100 bg-red-50/50 px-2.5 py-1.5 text-[12px] font-medium text-red-500 transition-colors hover:bg-red-100 hover:text-red-700"
      >
        <Trash2 size={12} />
        Delete
      </button>
    </div>
  </div>
);

// ─── Club section ─────────────────────────────────────────────────────────────

type ClubSectionProps = { clubId: string };

const ClubSection = ({ clubId }: ClubSectionProps) => {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedSportId    = useSessionStore((s) => s.selectedSportId);
  const setSelectedSportId = useSessionStore((s) => s.setSelectedSportId);

  const [editTarget,         setEditTarget]         = useState<ClubSportDetails | null>(null);
  const [deleteTarget,       setDeleteTarget]       = useState<ClubSportDetails | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");
  const [isAddSportOpen,     setIsAddSportOpen]     = useState(false);

  const clubQuery = useQuery({
    queryKey: ["clubs", "details", clubId],
    queryFn: () => clubsService.getClubById(clubId),
  });

  const createForm = useForm<CreateSportFormValues>({
    resolver: zodResolver(createSportSchema),
    defaultValues: { name: "", description: "", type: "Soccer" },
  });
  const editForm = useForm<UpdateSportFormValues>({
    resolver: zodResolver(updateSportSchema),
    defaultValues: { name: "", description: "", type: "Soccer", isActive: true },
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["clubs", "details", clubId] });
    void queryClient.invalidateQueries({ queryKey: ["clubs", "list"] });
    void queryClient.invalidateQueries({ queryKey: ["sports", "list"] });
  };

  const createMutation = useMutation({
    mutationFn: (v: CreateSportFormValues) =>
      sportsService.createSport({
        name: v.name.trim(), description: v.description.trim(), type: v.type.trim(), clubId,
      } satisfies CreateSportRequest),
    onSuccess: (res) => {
      pushToast(res.message ?? "Sport added.", "success");
      setIsAddSportOpen(false);
      createForm.reset();
      invalidate();
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const updateMutation = useMutation({
    mutationFn: (v: UpdateSportFormValues) =>
      sportsService.updateSport(editTarget!.id, {
        name: v.name.trim(), description: v.description.trim(), type: v.type.trim(), isActive: v.isActive,
      } satisfies UpdateSportRequest),
    onSuccess: (res) => {
      pushToast(res.message ?? "Sport updated.", "success");
      setEditTarget(null);
      invalidate();
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (sportId: string) => sportsService.deleteSport(sportId),
    onSuccess: (res, deletedId) => {
      if (selectedSportId === deletedId) {
        const next = clubQuery.data?.data?.sports.find((s) => s.id !== deletedId)?.id ?? null;
        setSelectedSportId(next);
      }
      pushToast(res.message ?? "Sport deleted.", "success");
      setDeleteTarget(null);
      setDeleteConfirmInput("");
      invalidate();
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  if (clubQuery.isLoading) return <PageLoader label="Loading club…" />;
  if (!clubQuery.data?.data) return null;

  const club = clubQuery.data.data;
  const totalMembers = club.sports.reduce((n, s) => n + s.members.length, 0);
  const totalGroups  = club.sports.reduce((n, s) => n + s.groups.length,  0);

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-tertiary px-8 py-9 text-white">
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg font-bold">
                {getInitials(club.name)}
              </div>
              <div>
                <h2 className="text-2xl font-bold tracking-tight">{club.name}</h2>
                <p className="mt-1 text-sm leading-relaxed text-white/50">
                  {club.description?.trim() || "No description provided."}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-[11px] text-white/30">#{club.inviteCode}</span>
                  {!club.isActive && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/40">Inactive</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <img src="/logo_white.svg" alt="" aria-hidden className="h-8 w-auto opacity-20" />
              <Button
                onClick={() => navigate(`/clubs/${clubId}/edit`)}
                className="h-9 gap-2 border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <Pencil size={13} />
                Edit club
              </Button>
              <Button
                onClick={() => navigate(`/clubs/${clubId}/sports/new`)}
                className="h-9 gap-2 bg-secondary font-semibold text-white hover:bg-[#be1727]"
              >
                <Plus size={14} />
                Add sport
              </Button>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-8 border-t border-white/10 pt-6">
            {[
              { label: "Sports",  value: club.sports.length,                                      icon: <Trophy size={13} /> },
              { label: "Members", value: totalMembers,                                             icon: <Users  size={13} /> },
              { label: "Groups",  value: totalGroups,                                              icon: <Layers size={13} /> },
              { label: "Roles",   value: club.sports.reduce((n, s) => n + s.roles.length, 0),     icon: <Shield size={13} /> },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-2xl font-bold">{s.value}</p>
                <div className="mt-0.5 flex items-center gap-1 text-[12px] text-white/40">
                  {s.icon}
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sports list */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-tertiary">Sports</h3>
            <p className="text-sm text-[#64708b]">
              {club.sports.length === 0
                ? "No sports yet. Add the first one."
                : `${club.sports.length} sport${club.sports.length !== 1 ? "s" : ""} in this club.`}
            </p>
          </div>
          <Button onClick={() => setIsAddSportOpen(true)} className="gap-2">
            <Plus size={14} />
            Add sport
          </Button>
        </div>

        {club.sports.length === 0 ? (
          <EmptyState title="No sports" description="Add the first sport to get started." />
        ) : (
          <div className="space-y-2">
            {club.sports.map((sport) => (
              <SportRow
                key={sport.id}
                sport={sport}
                onEdit={(s) => {
                  setEditTarget(s);
                  editForm.reset({ name: s.name, description: s.description ?? "", type: "Soccer", isActive: s.isActive });
                }}
                onDelete={(s) => {
                  setDeleteTarget(s);
                  setDeleteConfirmInput("");
                }}
              />
            ))}
          </div>
        )}
      </Card>

      {/* Add sport modal */}
      <Modal isOpen={isAddSportOpen} onClose={() => setIsAddSportOpen(false)} title="Add sport" description="Create a new sport under this club.">
        <form className="space-y-3" onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <Input {...createForm.register("name")} placeholder="e.g. Football" />
            {createForm.formState.errors.name && <p className="mt-1 text-xs text-secondary">{createForm.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Input {...createForm.register("description")} placeholder="Short description" />
            {createForm.formState.errors.description && <p className="mt-1 text-xs text-secondary">{createForm.formState.errors.description.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <Input {...createForm.register("type")} placeholder="Soccer, Basketball, …" />
            {createForm.formState.errors.type && <p className="mt-1 text-xs text-secondary">{createForm.formState.errors.type.message}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsAddSportOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending}>Add sport</Button>
          </div>
        </form>
      </Modal>

      {/* Edit sport modal */}
      <Modal isOpen={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit sport" description={`Update details for ${editTarget?.name ?? "sport"}.`}>
        <form className="space-y-3" onSubmit={editForm.handleSubmit((v) => updateMutation.mutate(v))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <Input {...editForm.register("name")} />
            {editForm.formState.errors.name && <p className="mt-1 text-xs text-secondary">{editForm.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Input {...editForm.register("description")} />
            {editForm.formState.errors.description && <p className="mt-1 text-xs text-secondary">{editForm.formState.errors.description.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <Input {...editForm.register("type")} />
            {editForm.formState.errors.type && <p className="mt-1 text-xs text-secondary">{editForm.formState.errors.type.message}</p>}
          </div>
          <ToggleSwitch
            enabled={editForm.watch("isActive")}
            onChange={(v) => editForm.setValue("isActive", v)}
            label="Active"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" isLoading={updateMutation.isPending}>Save changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete sport modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => { setDeleteTarget(null); setDeleteConfirmInput(""); }}
        title="Delete sport"
        description={`Type "${deleteTarget?.name ?? ""}" to confirm. This cannot be undone.`}
      >
        <div className="space-y-3">
          <Input
            value={deleteConfirmInput}
            onChange={(e) => setDeleteConfirmInput(e.target.value)}
            placeholder={deleteTarget?.name ?? ""}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => { setDeleteTarget(null); setDeleteConfirmInput(""); }}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteConfirmInput !== deleteTarget?.name || deleteMutation.isPending}
              isLoading={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// ─── General section ──────────────────────────────────────────────────────────

type GeneralSectionProps = {
  form: ReturnType<typeof useForm<SettingsFormValues>>;
  isSaving: boolean;
  onSave: (v: SettingsFormValues) => void;
};

const GeneralSection = ({ form, isSaving, onSave }: GeneralSectionProps) => (
  <div className="space-y-5">
    <SectionHeader
      icon={<Settings2 size={18} />}
      title="General"
      description="Manage your platform defaults and communication preferences."
    />
    <Card>
      <form className="space-y-5" onSubmit={form.handleSubmit(onSave)}>
        <FieldRow
          label="Club name"
          description="The display name of your club shown across the platform."
        >
          <Input {...form.register("clubName")} className="max-w-sm" />
          {form.formState.errors.clubName && (
            <p className="mt-1 text-xs text-secondary">{form.formState.errors.clubName.message}</p>
          )}
        </FieldRow>

        <Divider />

        <FieldRow
          label="Timezone"
          description="Used to display dates and schedule events correctly."
        >
          <div className="max-w-sm">
            <Select
              value={form.watch("timezone")}
              onChange={(value) => form.setValue("timezone", value)}
              options={[
                { label: "UTC",            value: "UTC"            },
                { label: "Europe/London",  value: "Europe/London"  },
                { label: "Asia/Riyadh",    value: "Asia/Riyadh"    },
              ]}
            />
          </div>
        </FieldRow>

        <Divider />

        <FieldRow
          label="Notifications"
          description="Receive push and email notifications for club activity."
        >
          <ToggleSwitch
            enabled={form.watch("notificationsEnabled")}
            onChange={(v) => form.setValue("notificationsEnabled", v)}
            label="Enable notifications"
          />
        </FieldRow>

        <div className="flex justify-end border-t border-[#eef1f8] pt-4">
          <Button type="submit" isLoading={isSaving}>Save changes</Button>
        </div>
      </form>
    </Card>
  </div>
);

// ─── Members section ──────────────────────────────────────────────────────────

// ─── Invite share modal ───────────────────────────────────────────────────────

type InviteShareModalProps = {
  isOpen: boolean;
  onClose: () => void;
  inviteCode: string;
};

const InviteShareModal = ({ isOpen, onClose, inviteCode }: InviteShareModalProps) => {
  const inviteLink = `${window.location.origin}/invite?code=${encodeURIComponent(inviteCode)}`;
  const [copiedLink, setCopiedLink] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  // Hidden high-res canvas used to extract QR pixel data for PDF / Web Share
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const getQrDataUrl = () => qrCanvasRef.current?.toDataURL("image/png") ?? null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  // Tries Web Share API with the QR image on mobile; falls back to text link on desktop
  const handleShareWithImage = async (via: "whatsapp" | "email") => {
    const shareText = `You're invited to join our sports club!\n\nInvite code: ${inviteCode}\nJoin here: ${inviteLink}`;
    const dataUrl = getQrDataUrl();

    if (dataUrl) {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `invite-${inviteCode}.png`, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "Club Invitation", text: shareText });
          return;
        }
      } catch {
        // cancelled or not supported — fall through to text fallback
      }
    }

    if (via === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank");
    } else {
      const subject = encodeURIComponent("You're invited to join our sports club!");
      const body = encodeURIComponent(
        `Hi,\n\nYou've been invited to join our sports club.\n\nClick the link below to join:\n${inviteLink}\n\nOr enter the code manually: ${inviteCode}\n\nSee you on the field!`,
      );
      window.open(`mailto:?subject=${subject}&body=${body}`);
    }
  };

  // Builds the PDF entirely with jsPDF primitives — no html2canvas, no oklab errors
  const handleDownloadPdf = () => {
    const dataUrl = getQrDataUrl();
    setIsGeneratingPdf(true);
    try {
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pw = pdf.internal.pageSize.getWidth();

      // Outer card background
      pdf.setFillColor(238, 243, 255);
      pdf.roundedRect(14, 14, pw - 28, 148, 7, 7, "F");

      // Accent top stripe
      pdf.setFillColor(61, 91, 219);
      pdf.roundedRect(14, 14, pw - 28, 10, 7, 7, "F");
      pdf.setFillColor(61, 91, 219);
      pdf.rect(14, 18, pw - 28, 6, "F");

      // Title
      pdf.setFontSize(20);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(30, 45, 90);
      pdf.text("Club Invitation", pw / 2, 40, { align: "center" });

      // Subtitle
      pdf.setFontSize(9.5);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(100, 112, 139);
      pdf.text("Scan the QR code or enter the invite code below to join", pw / 2, 48, { align: "center" });

      // White inner card behind QR
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(pw / 2 - 36, 54, 72, 72, 5, 5, "F");

      // QR code image
      if (dataUrl) {
        pdf.addImage(dataUrl, "PNG", pw / 2 - 33, 57, 66, 66);
      }

      // Code label
      pdf.setFontSize(7.5);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(139, 152, 182);
      pdf.text("INVITE CODE", pw / 2, 138, { align: "center" });

      // Code box
      pdf.setFillColor(255, 255, 255);
      pdf.setDrawColor(199, 212, 245);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(pw / 2 - 38, 141, 76, 12, 3, 3, "FD");

      // Code value
      pdf.setFontSize(15);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(30, 45, 90);
      pdf.text(inviteCode, pw / 2, 150, { align: "center", charSpace: 4 });

      // Link
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(61, 91, 219);
      pdf.text(inviteLink, pw / 2, 168, { align: "center", maxWidth: pw - 40 });

      pdf.save(`invite-${inviteCode}.pdf`);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Share invite code" size="md">
      {/* Hidden high-res QRCodeCanvas — used only for pixel data extraction */}
      <div className="sr-only" aria-hidden>
        <QRCodeCanvas
          ref={qrCanvasRef}
          value={inviteLink}
          size={512}
          bgColor="#ffffff"
          fgColor="#1e2d5a"
          level="M"
          includeMargin={false}
        />
      </div>

      {/* Visual card */}
      <div className="overflow-hidden rounded-2xl border border-[#dde3f0] bg-[#f0f4ff] p-6">
        {/* Header */}
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tertiary text-white">
            <QrCode size={18} />
          </div>
          <div>
            <p className="text-base font-bold text-tertiary">Club Invitation</p>
            <p className="text-xs text-[#64708b]">Scan or share this code to join</p>
          </div>
        </div>

        {/* QR + code */}
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-2xl border-4 border-white bg-white p-3 shadow-lg">
            <QRCodeSVG
              value={inviteLink}
              size={180}
              bgColor="#ffffff"
              fgColor="#1e2d5a"
              level="M"
              includeMargin={false}
            />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <p className="text-xs font-medium uppercase tracking-widest text-[#8b98b6]">invite code</p>
            <code className="rounded-xl border-2 border-[#c7d4f5] bg-white px-6 py-2.5 text-2xl font-black tracking-[0.25em] text-tertiary shadow-sm">
              {inviteCode}
            </code>
          </div>

          <div className="flex w-full items-center gap-2 rounded-xl border border-[#dde3f0] bg-white px-3 py-2">
            <ExternalLink size={13} className="shrink-0 text-[#8b98b6]" />
            <p className="flex-1 truncate text-[11px] text-[#64708b]">{inviteLink}</p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          onClick={() => void handleCopyLink()}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#dde3f0] bg-white px-4 py-2.5 text-sm font-medium text-tertiary transition-colors hover:bg-[#f4f6fb]"
        >
          {copiedLink ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
          {copiedLink ? "Copied!" : "Copy link"}
        </button>

        <button
          onClick={() => void handleShareWithImage("whatsapp")}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#c3f0d0] bg-[#edfff3] px-4 py-2.5 text-sm font-medium text-[#15803d] transition-colors hover:bg-[#d1fae5]"
        >
          <MessageCircle size={15} />
          WhatsApp
        </button>

        <button
          onClick={() => void handleShareWithImage("email")}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#c7d4f5] bg-[#eef3ff] px-4 py-2.5 text-sm font-medium text-[#3d5bdb] transition-colors hover:bg-[#e0e9ff]"
        >
          <Mail size={15} />
          Email
        </button>

        <button
          onClick={handleDownloadPdf}
          disabled={isGeneratingPdf}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#f0d5c3] bg-[#fff7f0] px-4 py-2.5 text-sm font-medium text-[#c2440f] transition-colors hover:bg-[#ffe8d6] disabled:opacity-60"
        >
          {isGeneratingPdf ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          {isGeneratingPdf ? "Generating…" : "Download PDF"}
        </button>
      </div>
    </Modal>
  );
};

// ─── Members section ──────────────────────────────────────────────────────────

type MembersSectionProps = {
  selectedClubId: string | null;
  generatedInviteCode: string | null;
  isRegenerating: boolean;
  onRegenerateCode: () => void;
  onCopyCode: () => void;
  onShareCode: () => void;
  inviteForm: ReturnType<typeof useForm<InviteByEmailValues>>;
  isInviting: boolean;
  onInvite: (v: InviteByEmailValues) => void;
};

const MembersSection = ({
  selectedClubId,
  generatedInviteCode,
  isRegenerating,
  onRegenerateCode,
  onCopyCode,
  onShareCode,
  inviteForm,
  isInviting,
  onInvite,
}: MembersSectionProps) => (
  <div className="space-y-5">
    <SectionHeader
      icon={<Users size={18} />}
      title="Members"
      description="Invite new members to your club via invite code or email."
    />

    {/* Invite code */}
    <Card>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-tertiary">Invite code</h3>
          <p className="mt-0.5 text-sm text-[#64708b]">Generate a shareable code that members can use to join the club.</p>
        </div>
        <Button
          onClick={onRegenerateCode}
          isLoading={isRegenerating}
          disabled={!selectedClubId}
          className="shrink-0 gap-2"
        >
          <RefreshCw size={14} />
          Generate new code
        </Button>
      </div>

      {!selectedClubId ? (
        <EmptyState title="Select a club" description="Choose a club from the sidebar to generate invite codes." />
      ) : (
        <div className="rounded-xl border border-[#e8edf8] bg-[#f7faff] p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[#8b98b6]">Latest generated code</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code className="rounded-lg border border-[#d9e3f7] bg-white px-4 py-2 text-lg font-bold tracking-widest text-tertiary">
              {generatedInviteCode ?? "─ ─ ─ ─ ─ ─"}
            </code>
            <Button
              variant="outline"
              onClick={onCopyCode}
              disabled={!generatedInviteCode}
              className="gap-2"
            >
              <Copy size={14} />
              Copy code
            </Button>
            <Button
              variant="outline"
              onClick={onShareCode}
              disabled={!generatedInviteCode}
              className="gap-2"
            >
              <Share2 size={14} />
              Share / QR
            </Button>
          </div>
          {!generatedInviteCode && (
            <p className="mt-2 text-xs text-[#a0aec0]">Click "Generate new code" to create an invite code.</p>
          )}
        </div>
      )}
    </Card>

    {/* Invite by email */}
    <Card>
      <div className="mb-4">
        <h3 className="text-base font-semibold text-tertiary">Invite by email</h3>
        <p className="mt-0.5 text-sm text-[#64708b]">
          Send a direct invitation. A pending membership will be created automatically.
        </p>
      </div>

      {!selectedClubId ? (
        <EmptyState title="Select a club" description="Choose a club from the sidebar to send invites." />
      ) : (
        <form className="space-y-4" onSubmit={inviteForm.handleSubmit(onInvite)}>
          <FieldRow label="Email address" description="The recipient will receive an invitation link at this address.">
            <Input
              type="email"
              placeholder="user@example.com"
              {...inviteForm.register("email")}
              disabled={isInviting}
              className="max-w-sm"
            />
            {inviteForm.formState.errors.email && (
              <p className="mt-1 text-xs text-secondary">{inviteForm.formState.errors.email.message}</p>
            )}
          </FieldRow>

          <Divider />

          <FieldRow label="Member name" description="Pre-fills the member profile upon accepting the invite.">
            <div className="grid max-w-sm grid-cols-2 gap-3">
              <div>
                <Input
                  placeholder="First name"
                  {...inviteForm.register("firstName")}
                  disabled={isInviting}
                />
                {inviteForm.formState.errors.firstName && (
                  <p className="mt-1 text-xs text-secondary">{inviteForm.formState.errors.firstName.message}</p>
                )}
              </div>
              <div>
                <Input
                  placeholder="Last name"
                  {...inviteForm.register("lastName")}
                  disabled={isInviting}
                />
                {inviteForm.formState.errors.lastName && (
                  <p className="mt-1 text-xs text-secondary">{inviteForm.formState.errors.lastName.message}</p>
                )}
              </div>
            </div>
          </FieldRow>

          <div className="flex justify-end border-t border-[#eef1f8] pt-4">
            <Button type="submit" isLoading={isInviting} className="gap-2">
              <Mail size={14} />
              Send invite
            </Button>
          </div>
        </form>
      )}
    </Card>
  </div>
);

// ─── Appearance section ───────────────────────────────────────────────────────

type AppearanceSectionProps = {
  selectedClubId: string | null;
  logoFile: File | null;
  onLogoChange: (file: File | null) => void;
  onUpload: () => void;
  onReset: () => void;
};

const AppearanceSection = ({ selectedClubId, logoFile, onLogoChange, onUpload, onReset }: AppearanceSectionProps) => (
  <div className="space-y-5">
    <SectionHeader
      icon={<ImageIcon size={18} />}
      title="Appearance"
      description="Customize your club's visual identity within the app."
    />
    <Card>
      <div className="mb-4">
        <h3 className="text-base font-semibold text-tertiary">Club logo</h3>
        <p className="mt-0.5 text-sm text-[#64708b]">
          Upload a custom logo. It is stored locally in the browser and applied across the UI.
        </p>
      </div>

      {!selectedClubId ? (
        <EmptyState title="Select a club" description="Choose a club from the sidebar to set a custom logo." />
      ) : (
        <div className="space-y-4">
          <FieldRow label="Upload logo" description="Accepted formats: PNG, JPG, SVG, WEBP. Stored in browser local storage.">
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => onLogoChange(e.target.files?.[0] ?? null)}
              className="max-w-sm"
            />
          </FieldRow>

          <div className="flex justify-end gap-2 border-t border-[#eef1f8] pt-4">
            <Button type="button" variant="outline" onClick={onReset}>
              Reset to default
            </Button>
            <Button type="button" onClick={onUpload} disabled={!logoFile}>
              Upload logo
            </Button>
          </div>
        </div>
      )}
    </Card>
  </div>
);

// ─── Shared layout primitives ─────────────────────────────────────────────────

const SectionHeader = ({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) => (
  <div className="flex items-center gap-3">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef3ff] text-primary">
      {icon}
    </div>
    <div>
      <h2 className="text-base font-semibold text-tertiary">{title}</h2>
      <p className="text-sm text-[#64708b]">{description}</p>
    </div>
  </div>
);

const FieldRow = ({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
    <div className="min-w-0 sm:w-56 sm:shrink-0">
      <p className="text-sm font-medium text-gray-800">{label}</p>
      {description && <p className="mt-0.5 text-xs leading-relaxed text-[#8b98b6]">{description}</p>}
    </div>
    <div className="flex-1">{children}</div>
  </div>
);

const Divider = () => <div className="border-t border-[#f0f3fa]" />;

// ─── Page ─────────────────────────────────────────────────────────────────────

export const SettingsPage = () => {
  usePageTitle("Club Settings");
  const { pushToast } = useToast();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const [activeSection, setActiveSection] = useState<SectionId>("club");
  const [generatedInviteCode, setGeneratedInviteCode] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ["clubs", "settings"],
    queryFn: clubsService.getSettings,
  });

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { clubName: "", timezone: "UTC", notificationsEnabled: true },
  });
  const inviteForm = useForm<InviteByEmailValues>({
    resolver: zodResolver(inviteByEmailSchema),
    defaultValues: { email: "", firstName: "", lastName: "" },
  });

  useEffect(() => {
    if (settingsQuery.data?.data) form.reset(settingsQuery.data.data);
  }, [form, settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (values: SettingsFormValues) => values,
    onSuccess: () => pushToast("Settings saved.", "success"),
  });
  const regenerateInviteMutation = useMutation({
    mutationFn: (clubId: string) => clubsService.regenerateInviteCode(clubId),
    onSuccess: (res) => {
      setGeneratedInviteCode(res.data?.inviteCode ?? null);
      pushToast(res.message ?? "Invite code regenerated.", "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });
  const inviteByEmailMutation = useMutation({
    mutationFn: (values: InviteByEmailValues) => {
      if (!selectedClubId) throw new Error("Select a club first.");
      return clubsService.inviteByEmail(selectedClubId, {
        email: values.email.trim(), firstName: values.firstName.trim(), lastName: values.lastName.trim(),
      });
    },
    onSuccess: (res) => {
      const inviteUrl = res.data?.inviteUrl;
      pushToast(res.message ?? "Invitation sent.", "success");
      inviteForm.reset();
      if (inviteUrl) void navigator.clipboard.writeText(inviteUrl).catch(() => {});
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const handleCopyInviteCode = async () => {
    if (!generatedInviteCode) return;
    try {
      await navigator.clipboard.writeText(generatedInviteCode);
      pushToast("Invite code copied.", "success");
    } catch {
      pushToast("Clipboard access blocked. Copy manually.", "error");
    }
  };

  if (settingsQuery.isLoading) return <PageLoader label="Loading settings..." />;

  // Hide "Club" tab when no club context
  const visibleNav = (!env.clubId || !selectedClubId)
    ? NAV_ITEMS.filter((n) => n.id !== "club")
    : NAV_ITEMS;

  // If active tab was hidden, fall back to first visible
  const resolvedSection = visibleNav.find((n) => n.id === activeSection)
    ? activeSection
    : (visibleNav[0]?.id ?? "general");

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tertiary text-white">
          <Bell size={18} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-tertiary">Settings</h1>
          <p className="text-sm text-[#64708b]">Manage your club configuration and preferences.</p>
        </div>
      </div>

      {/* Body: sidebar + content */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">

        {/* Sidebar nav */}
        <nav className="flex shrink-0 flex-row gap-1 overflow-x-auto rounded-2xl border border-[#dde3f0] bg-white p-2 shadow-sm lg:w-52 lg:flex-col">
          {visibleNav.map((item) => {
            const active = item.id === resolvedSection;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                  active
                    ? "bg-tertiary text-white"
                    : "text-[#64708b] hover:bg-[#f4f6fb] hover:text-tertiary",
                )}
              >
                <span className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                  active ? "bg-white/15" : "bg-[#eef3ff] text-primary",
                )}>
                  {item.icon}
                </span>
                <div className="hidden min-w-0 lg:block">
                  <p className="truncate text-[13px] font-medium">{item.label}</p>
                  <p className={cn("truncate text-[11px] leading-tight", active ? "text-white/60" : "text-[#a0aec0]")}>
                    {item.description}
                  </p>
                </div>
                <span className="truncate text-[13px] font-medium lg:hidden">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          {resolvedSection === "club" && env.clubId && selectedClubId && (
            <ClubSection clubId={selectedClubId} />
          )}

          {resolvedSection === "general" && (
            <GeneralSection
              form={form}
              isSaving={saveMutation.isPending}
              onSave={(v) => saveMutation.mutate(v)}
            />
          )}

          {resolvedSection === "members" && (
            <MembersSection
              selectedClubId={selectedClubId}
              generatedInviteCode={generatedInviteCode}
              isRegenerating={regenerateInviteMutation.isPending}
              onRegenerateCode={() => selectedClubId && regenerateInviteMutation.mutate(selectedClubId)}
              onCopyCode={() => void handleCopyInviteCode()}
              onShareCode={() => setIsShareModalOpen(true)}
              inviteForm={inviteForm}
              isInviting={inviteByEmailMutation.isPending}
              onInvite={(v) => inviteByEmailMutation.mutate(v)}
            />
          )}

          {generatedInviteCode && (
            <InviteShareModal
              isOpen={isShareModalOpen}
              onClose={() => setIsShareModalOpen(false)}
              inviteCode={generatedInviteCode}
            />
          )}

          {resolvedSection === "appearance" && (
            <AppearanceSection
              selectedClubId={selectedClubId}
              logoFile={logoFile}
              onLogoChange={setLogoFile}
              onUpload={() => {
                if (!logoFile || !selectedClubId) { pushToast("Please select a logo image.", "error"); return; }
                const reader = new FileReader();
                reader.onload = () => {
                  const result = typeof reader.result === "string" ? reader.result : "";
                  if (!result) { pushToast("Failed to read logo file.", "error"); return; }
                  writeClubLogoPath(selectedClubId, result);
                  setLogoFile(null);
                  pushToast("Club logo updated.", "success");
                };
                reader.onerror = () => pushToast("Failed to read logo file.", "error");
                reader.readAsDataURL(logoFile);
              }}
              onReset={() => {
                if (selectedClubId) writeClubLogoPath(selectedClubId, null);
                setLogoFile(null);
                pushToast("Club logo reset to default.", "success");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
