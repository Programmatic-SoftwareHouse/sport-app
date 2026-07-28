import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Check,
  Copy,
  Mail,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Settings2,
  ShieldX,
  Trash2,
  UserCircle2,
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
import { Select, type SelectOption } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { clubMembersService } from "@/services/club-members.service";
import { clubUserAssignmentsService } from "@/services/club-user-assignments.service";
import { clubsService } from "@/services/clubs.service";
import { groupsService } from "@/services/groups.service";
import { sportsService } from "@/services/sports.service";
import { teamsService } from "@/services/teams.service";

type AssignmentScope = "club" | "sport" | "group" | "team";
type AssignmentAction = "assign-member" | "remove-member" | "assign-role" | "remove-role";
type StatusFilter = "all" | "pending" | "approved" | "rejected";

type MemberRecord = {
  userId: string;
  name: string;
  email: string;
  status: string;
  joinedAt: string | null;
  roles: string[];
};

const scopedActionOptions: SelectOption[] = [
  { label: "Assign member", value: "assign-member" },
  { label: "Remove member", value: "remove-member" },
  { label: "Assign role", value: "assign-role" },
  { label: "Remove role", value: "remove-role" },
];

const clubActionOptions: SelectOption[] = [
  { label: "Assign role", value: "assign-role" },
  { label: "Remove role", value: "remove-role" },
];

const formatMemberDate = (value: string | null) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const getStatusBadgeVariant = (status: string): "warning" | "success" | "danger" | "default" => {
  const s = status.trim().toLowerCase();
  if (s.includes("pending") || s.includes("request")) return "warning";
  if (s.includes("approved") || s.includes("active")) return "success";
  if (s.includes("rejected") || s.includes("blocked")) return "danger";
  return "default";
};

const canApproveOrReject = (status: string) =>
  status.trim().toLowerCase().includes("pending") ||
  status.trim().toLowerCase().includes("request");

const isApproved = (status: string) =>
  status.trim().toLowerCase().includes("approved") ||
  status.trim().toLowerCase().includes("active");

const isRejected = (status: string) =>
  status.trim().toLowerCase().includes("rejected") ||
  status.trim().toLowerCase().includes("blocked");

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return name.slice(0, 2).toUpperCase() || "?";
};

// ── Scope selector ─────────────────────────────────────────────────────────────

const scopeItems: { value: AssignmentScope; label: string; description: string }[] = [
  { value: "club", label: "Club", description: "Club-level role" },
  { value: "sport", label: "Sport", description: "Specific sport" },
  { value: "group", label: "Group", description: "Training group" },
  { value: "team", label: "Team", description: "Competition team" },
];

const ScopeSelector = ({
  value,
  onChange,
}: {
  value: AssignmentScope;
  onChange: (s: AssignmentScope) => void;
}) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {scopeItems.map((item) => (
      <button
        key={item.value}
        type="button"
        onClick={() => onChange(item.value)}
        className={cn(
          "flex flex-col items-center rounded-xl border p-3 text-center transition-all",
          value === item.value
            ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-primary)]"
            : "border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:bg-gray-50",
        )}
      >
        <span className="text-sm font-semibold">{item.label}</span>
        <span className="mt-0.5 text-xs opacity-70">{item.description}</span>
      </button>
    ))}
  </div>
);

// ── Assignment modal ───────────────────────────────────────────────────────────

type AssignmentModalProps = {
  member: MemberRecord | null;
  isOpen: boolean;
  onClose: () => void;
  selectedClubId: string;
  selectedSportId: string | null;
  sportOptions: SelectOption[];
  groupOptions: SelectOption[];
  teamOptions: SelectOption[];
  roleOptions: SelectOption[];
  assignmentSportId: string;
  setAssignmentSportId: (v: string) => void;
  onSuccess: () => void;
};

const AssignmentModal = ({
  member,
  isOpen,
  onClose,
  selectedClubId,
  selectedSportId,
  sportOptions,
  groupOptions,
  teamOptions,
  roleOptions,
  assignmentSportId,
  setAssignmentSportId,
  onSuccess,
}: AssignmentModalProps) => {
  const { pushToast } = useToast();
  const [scope, setScope] = useState<AssignmentScope>("sport");
  const [action, setAction] = useState<AssignmentAction>("assign-member");
  const [groupId, setGroupId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [roleId, setRoleId] = useState("");

  useEffect(() => {
    if (isOpen) {
      setScope("sport");
      setAction("assign-member");
      setGroupId("");
      setTeamId("");
      setRoleId("");
      if (selectedSportId && !assignmentSportId) setAssignmentSportId(selectedSportId);
    }
  }, [isOpen, selectedSportId, assignmentSportId, setAssignmentSportId]);

  useEffect(() => {
    if (scope === "club" && action !== "assign-role" && action !== "remove-role") {
      setAction("assign-role");
    }
  }, [scope, action]);

  const actionOptions = scope === "club" ? clubActionOptions : scopedActionOptions;
  const isRoleAction = action === "assign-role" || action === "remove-role";
  const scopedEntityId =
    scope === "sport" ? assignmentSportId : scope === "group" ? groupId : teamId;

  const canSubmit =
    Boolean(member?.userId) &&
    (scope === "club" || Boolean(scopedEntityId)) &&
    (!isRoleAction || Boolean(roleId));

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedClubId || !member) throw new Error("No member selected.");
      if (isRoleAction && !roleId) throw new Error("Select a domain role.");
      if (scope === "club") {
        return action === "assign-role"
          ? clubUserAssignmentsService.assignClubRole(selectedClubId, member.userId, roleId)
          : clubUserAssignmentsService.removeClubRole(selectedClubId, member.userId, roleId);
      }
      if (!scopedEntityId) throw new Error(`Select a ${scope} first.`);
      if (action === "assign-member")
        return clubUserAssignmentsService.assignScopedMember(scope, selectedClubId, scopedEntityId, member.userId);
      if (action === "remove-member")
        return clubUserAssignmentsService.removeScopedMember(scope, selectedClubId, scopedEntityId, member.userId);
      if (action === "assign-role")
        return clubUserAssignmentsService.assignScopedRole(scope, selectedClubId, scopedEntityId, member.userId, roleId);
      return clubUserAssignmentsService.removeScopedRole(scope, selectedClubId, scopedEntityId, member.userId, roleId);
    },
    onSuccess: (res) => {
      pushToast(res?.message ?? "Assignment updated.", "success");
      onSuccess();
      onClose();
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  if (!member) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manage assignments"
      description="Assign or remove this member from a scope within your club."
    >
      <div className="mb-5 flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-sm font-bold text-white">
          {getInitials(member.name) || <UserCircle2 size={16} />}
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">{member.name}</p>
          <p className="text-xs text-gray-500">{member.email}</p>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">1. Choose scope</p>
          <ScopeSelector value={scope} onChange={setScope} />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">2. Choose action</p>
          <Select options={actionOptions} value={action} onChange={(v) => setAction(v as AssignmentAction)} />
        </div>
        {(scope === "sport" || scope === "group" || scope === "team") && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">3. Select sport</p>
            <Select options={sportOptions} value={assignmentSportId} onChange={setAssignmentSportId} placeholder="Select sport" />
          </div>
        )}
        {scope === "group" && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">4. Select group</p>
            <Select options={groupOptions} value={groupId} onChange={setGroupId} placeholder="Select group" />
          </div>
        )}
        {scope === "team" && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">4. Select team</p>
            <Select options={teamOptions} value={teamId} onChange={setTeamId} placeholder="Select team" />
          </div>
        )}
        {isRoleAction && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              {scope === "club" ? "3." : "5."} Select role
            </p>
            <Select options={roleOptions} value={roleId} onChange={setRoleId} placeholder="Select domain role" />
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
        <Button disabled={!canSubmit} isLoading={mutation.isPending} onClick={() => mutation.mutate()}>Apply</Button>
      </div>
    </Modal>
  );
};

// ── Filter tabs ────────────────────────────────────────────────────────────────

const statusTabs: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const StatusTabs = ({
  value,
  onChange,
  counts,
}: {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
  counts: Record<StatusFilter, number>;
}) => (
  <div className="flex gap-0.5">
    {statusTabs.map((tab) => {
      const isActive = value === tab.value;
      const count = counts[tab.value];
      return (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
            isActive ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100 hover:text-gray-800",
          )}
        >
          {tab.label}
          {count > 0 && (
            <span className={cn("ml-1.5 text-[11px]", isActive ? "text-white/60" : "text-gray-400")}>
              {count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

// ── Row action menu ────────────────────────────────────────────────────────────

const RowMenu = ({
  onAssign,
  onRemove,
  isRemoving,
  disabled,
}: {
  onAssign: () => void;
  onRemove: () => void;
  isRemoving: boolean;
  disabled: boolean;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:pointer-events-none disabled:opacity-40"
      >
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 min-w-[168px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          <button
            type="button"
            className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-gray-700 hover:bg-gray-50"
            onClick={() => { setOpen(false); onAssign(); }}
          >
            <Settings2 size={13} className="text-gray-400" />
            Manage assignments
          </button>
          <div className="mx-3 border-t border-gray-100" />
          <button
            type="button"
            className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-red-600 hover:bg-red-50"
            onClick={() => { setOpen(false); onRemove(); }}
          >
            <Trash2 size={13} />
            {isRemoving ? "Removing…" : "Remove member"}
          </button>
        </div>
      )}
    </div>
  );
};

// ── Member row ─────────────────────────────────────────────────────────────────

type MemberRowProps = {
  member: MemberRecord;
  isApprovingThis: boolean;
  isRejectingThis: boolean;
  isRemovingThis: boolean;
  onApprove: () => void;
  onReject: () => void;
  onAssign: () => void;
  onRemove: () => void;
};

const MemberRow = ({
  member,
  isApprovingThis,
  isRejectingThis,
  isRemovingThis,
  onApprove,
  onReject,
  onAssign,
  onRemove,
}: MemberRowProps) => {
  const isPending = canApproveOrReject(member.status);
  const isBusy = isApprovingThis || isRejectingThis || isRemovingThis;
  const joinDate = formatMemberDate(member.joinedAt);

  return (
    <div className="flex items-center gap-4 px-5 py-4">
      {/* Avatar */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-sm font-bold text-white">
        {getInitials(member.name) || <UserCircle2 size={16} />}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-gray-900">{member.name}</span>
          <Badge variant={getStatusBadgeVariant(member.status)}>{member.status}</Badge>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="text-sm text-gray-500">{member.email}</span>
          {joinDate && <span className="text-[13px] text-gray-400">· {joinDate}</span>}
          {member.roles.length > 0 && (
            <span className="text-[13px] text-gray-400">
              · {member.roles.slice(0, 2).join(", ")}
              {member.roles.length > 2 && ` +${member.roles.length - 2}`}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1">
        {isPending && (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={onApprove}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 disabled:pointer-events-none disabled:opacity-40"
            >
              <CheckCircle2 size={13} />
              {isApprovingThis ? "Approving…" : "Approve"}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={onReject}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-red-600 hover:bg-red-50 disabled:pointer-events-none disabled:opacity-40"
            >
              <ShieldX size={13} />
              {isRejectingThis ? "Rejecting…" : "Reject"}
            </button>
          </>
        )}
        <RowMenu
          onAssign={onAssign}
          onRemove={onRemove}
          isRemoving={isRemovingThis}
          disabled={isBusy}
        />
      </div>
    </div>
  );
};

// ── Invite modal ───────────────────────────────────────────────────────────────

type InviteTab = "email" | "code";

const InviteModal = ({
  isOpen,
  onClose,
  clubId,
  inviteCode,
  onRegenerateCode,
  isRegenerating,
}: {
  isOpen: boolean;
  onClose: () => void;
  clubId: string;
  inviteCode: string;
  onRegenerateCode: () => void;
  isRegenerating: boolean;
}) => {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<InviteTab>("email");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTab("email");
      setEmail("");
      setFirstName("");
      setLastName("");
      setCopied(false);
    }
  }, [isOpen]);

  const inviteMutation = useMutation({
    mutationFn: () =>
      clubsService.inviteByEmail(clubId, {
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      }),
    onSuccess: (res) => {
      pushToast(res.message ?? "Invite sent.", "success");
      onClose();
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const canSubmit = email.trim().length > 0 && firstName.trim().length > 0 && lastName.trim().length > 0;

  const copyCode = () => {
    void navigator.clipboard.writeText(inviteCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add member" description="Invite someone to join your club.">
      {/* Tabs */}
      <div className="mb-5 flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
        {([["email", "Invite by email"], ["code", "Share invite code"]] as [InviteTab, string][]).map(([t, label]) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 rounded-md py-1.5 text-[13px] font-medium transition-colors",
              tab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "email" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-gray-700">First name</label>
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-gray-700">Last name</label>
              <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-gray-700">Email address</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@example.com" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={inviteMutation.isPending}>Cancel</Button>
            <Button disabled={!canSubmit} isLoading={inviteMutation.isPending} onClick={() => inviteMutation.mutate()}>
              <Mail size={14} />
              Send invite
            </Button>
          </div>
        </div>
      )}

      {tab === "code" && (
        <div className="space-y-4">
          <p className="text-[13px] text-gray-500">
            Share this code with anyone you want to invite. They can use it to join your club directly.
          </p>
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
              <p className="font-mono text-lg font-bold tracking-widest text-gray-900">
                {inviteCode || "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
            >
              {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
            </button>
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 pt-3">
            <p className="text-[12px] text-gray-400">Regenerating creates a new code and invalidates the old one.</p>
            <button
              type="button"
              disabled={isRegenerating}
              onClick={onRegenerateCode}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-40"
            >
              <RefreshCw size={13} className={isRegenerating ? "animate-spin" : ""} />
              Regenerate
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

// ── Main page ─────────────────────────────────────────────────────────────────

export const ClubMembersPage = () => {
  usePageTitle("Club Members");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((s) => s.selectedClubId);
  const selectedSportId = useSessionStore((s) => s.selectedSportId);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [assignmentSportId, setAssignmentSportId] = useState(selectedSportId ?? "");
  const [assignmentModalMember, setAssignmentModalMember] = useState<MemberRecord | null>(null);
  const [confirmRemoveMember, setConfirmRemoveMember] = useState<MemberRecord | null>(null);
  const [confirmRejectMember, setConfirmRejectMember] = useState<MemberRecord | null>(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState("");

  const membersQuery = useQuery({
    queryKey: ["clubs", "members", selectedClubId, "all"],
    queryFn: () => clubMembersService.getMembers(selectedClubId!, "all"),
    enabled: Boolean(selectedClubId),
  });
  const allMembers: MemberRecord[] = membersQuery.data?.data ?? [];

  const clubQuery = useQuery({
    queryKey: ["clubs", "details", selectedClubId],
    queryFn: () => clubsService.getClubById(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  useEffect(() => {
    const code = (clubQuery.data as { data?: { inviteCode?: string } } | undefined)?.data?.inviteCode ?? "";
    if (code) setInviteCode(code);
  }, [clubQuery.data]);

  const regenerateCodeMutation = useMutation({
    mutationFn: () => clubsService.regenerateInviteCode(selectedClubId!),
    onSuccess: (res) => {
      const newCode = res.data?.inviteCode ?? "";
      setInviteCode(newCode);
      pushToast("Invite code regenerated.", "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const sportsQuery = useQuery({
    queryKey: ["clubs", "assignment-sports", selectedClubId],
    queryFn: () => sportsService.getSportsByClub(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });
  const groupsQuery = useQuery({
    queryKey: ["clubs", "assignment-groups", selectedClubId, assignmentSportId],
    queryFn: () => groupsService.getGroups({ sportId: assignmentSportId }),
    enabled: Boolean(selectedClubId && assignmentSportId),
  });
  const teamsQuery = useQuery({
    queryKey: ["clubs", "assignment-teams", selectedClubId],
    queryFn: () => teamsService.getTeams(),
    enabled: Boolean(selectedClubId),
  });
  const rolesQuery = useQuery({
    queryKey: ["clubs", "assignment-domain-roles", selectedClubId],
    queryFn: () => clubUserAssignmentsService.getDomainRoles(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const approveMutation = useMutation({
    mutationFn: (userId: string) => clubMembersService.approveMember(selectedClubId!, userId),
    onSuccess: (res) => {
      pushToast(res.message ?? "Member approved.", "success");
      void queryClient.invalidateQueries({ queryKey: ["clubs", "members", selectedClubId] });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const rejectMutation = useMutation({
    mutationFn: (userId: string) => clubMembersService.rejectMember(selectedClubId!, userId),
    onSuccess: (res) => {
      pushToast(res.message ?? "Member rejected.", "success");
      void queryClient.invalidateQueries({ queryKey: ["clubs", "members", selectedClubId] });
      setConfirmRejectMember(null);
    },
    onError: (err: Error) => { pushToast(err.message, "error"); setConfirmRejectMember(null); },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => clubMembersService.removeMember(selectedClubId!, userId),
    onSuccess: (res) => {
      pushToast(res.message ?? "Member removed.", "success");
      void queryClient.invalidateQueries({ queryKey: ["clubs", "members", selectedClubId] });
      setConfirmRemoveMember(null);
    },
    onError: (err: Error) => { pushToast(err.message, "error"); setConfirmRemoveMember(null); },
  });

  useEffect(() => {
    if (selectedSportId && !assignmentSportId) setAssignmentSportId(selectedSportId);
  }, [assignmentSportId, selectedSportId]);

  const sportOptions = useMemo(
    () => (sportsQuery.data?.data ?? []).map((s) => ({ label: s.name, value: s.id })),
    [sportsQuery.data?.data],
  );

  const groupOptions = useMemo(() => {
    const flatten = (
      nodes: Array<{ id: string; name?: string | null; subGroups?: unknown[] | null }>,
      depth = 0,
    ): SelectOption[] =>
      nodes.flatMap((g) => {
        const prefix = depth > 0 ? "— ".repeat(depth) : "";
        const current = { label: `${prefix}${g.name?.trim() || g.id}`, value: g.id };
        const nested = Array.isArray(g.subGroups)
          ? flatten(g.subGroups as Array<{ id: string; name?: string | null; subGroups?: unknown[] | null }>, depth + 1)
          : [];
        return [current, ...nested];
      });
    return flatten((groupsQuery.data?.data ?? []) as Array<{ id: string; name?: string | null; subGroups?: unknown[] | null }>);
  }, [groupsQuery.data?.data]);

  const teamOptions = useMemo(
    () =>
      (teamsQuery.data?.data ?? [])
        .filter((t) => (selectedClubId ? t.club?.id === selectedClubId : true))
        .filter((t) => (assignmentSportId ? t.sport?.id === assignmentSportId : true))
        .map((t) => ({ label: t.name, value: t.id })),
    [assignmentSportId, selectedClubId, teamsQuery.data?.data],
  );

  const roleOptions = useMemo(
    () => (rolesQuery.data ?? []).map((r) => ({ label: r.name, value: r.id })),
    [rolesQuery.data],
  );

  const counts: Record<StatusFilter, number> = useMemo(
    () => ({
      all: allMembers.length,
      pending: allMembers.filter((m) => canApproveOrReject(m.status)).length,
      approved: allMembers.filter((m) => isApproved(m.status)).length,
      rejected: allMembers.filter((m) => isRejected(m.status)).length,
    }),
    [allMembers],
  );

  const filteredMembers = useMemo(() => {
    let list = allMembers;
    if (statusFilter === "pending") list = list.filter((m) => canApproveOrReject(m.status));
    else if (statusFilter === "approved") list = list.filter((m) => isApproved(m.status));
    else if (statusFilter === "rejected") list = list.filter((m) => isRejected(m.status));
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q));
    // Pending always floats to top in "all" view
    if (statusFilter === "all") {
      return [
        ...list.filter((m) => canApproveOrReject(m.status)),
        ...list.filter((m) => !canApproveOrReject(m.status)),
      ];
    }
    return list;
  }, [allMembers, statusFilter, search]);

  if (!selectedClubId) {
    return <EmptyState title="Select a club first" description="Choose a club from the sidebar before managing members." />;
  }
  if (membersQuery.isLoading) return <PageLoader label="Loading members…" />;
  if (membersQuery.isError) {
    return <EmptyState title="Could not load members" description="Please verify member API permissions for your club and try again." />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-9 text-white">
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-white/40">Club Management</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Members</h1>
            <p className="mt-2 text-sm text-white/50">
              {counts.all} member{counts.all !== 1 ? "s" : ""}
              {counts.pending > 0 && (
                <span className="ml-2 inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-white/70">
                  {counts.pending} pending
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <img src="/logo_white.svg" alt="" aria-hidden className="h-8 w-auto opacity-20" />
            <Button
              className="gap-2 bg-white font-semibold text-[var(--color-tertiary)] hover:bg-white/90"
              onClick={() => setInviteModalOpen(true)}
            >
              <Plus size={14} />
              Add member
            </Button>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusTabs value={statusFilter} onChange={setStatusFilter} counts={counts} />
        <div className="w-full sm:w-64">
          <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members…" />
        </div>
      </div>

      {/* List */}
      {filteredMembers.length === 0 ? (
        <EmptyState
          title={search ? "No results" : statusFilter === "pending" ? "No pending requests" : "No members"}
          description={search ? "Try a different name or email." : "Members who join your club will appear here."}
        />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white">
          {filteredMembers.map((member, i) => {
            const isApprovingThis = approveMutation.isPending && approveMutation.variables === member.userId;
            const isRejectingThis = rejectMutation.isPending && rejectMutation.variables === member.userId;
            const isRemovingThis = removeMutation.isPending && removeMutation.variables === member.userId;
            return (
              <div key={member.userId}>
                {i > 0 && <div className="mx-5 border-t border-gray-100" />}
                <MemberRow
                  member={member}
                  isApprovingThis={isApprovingThis}
                  isRejectingThis={isRejectingThis}
                  isRemovingThis={isRemovingThis}
                  onApprove={() => approveMutation.mutate(member.userId)}
                  onReject={() => setConfirmRejectMember(member)}
                  onAssign={() => setAssignmentModalMember(member)}
                  onRemove={() => setConfirmRemoveMember(member)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Invite modal */}
      <InviteModal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        clubId={selectedClubId}
        inviteCode={inviteCode}
        onRegenerateCode={() => regenerateCodeMutation.mutate()}
        isRegenerating={regenerateCodeMutation.isPending}
      />

      {/* Assignment modal */}
      <AssignmentModal
        member={assignmentModalMember}
        isOpen={Boolean(assignmentModalMember)}
        onClose={() => setAssignmentModalMember(null)}
        selectedClubId={selectedClubId}
        selectedSportId={selectedSportId ?? null}
        sportOptions={sportOptions}
        groupOptions={groupOptions}
        teamOptions={teamOptions}
        roleOptions={roleOptions}
        assignmentSportId={assignmentSportId}
        setAssignmentSportId={setAssignmentSportId}
        onSuccess={() => void queryClient.invalidateQueries({ queryKey: ["clubs", "members", selectedClubId] })}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmRejectMember)}
        title="Reject membership request"
        message={`Reject ${confirmRejectMember?.name ?? "this member"}'s request to join the club?`}
        confirmText="Reject"
        cancelText="Cancel"
        onConfirm={() => { if (confirmRejectMember) rejectMutation.mutate(confirmRejectMember.userId); }}
        onCancel={() => setConfirmRejectMember(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmRemoveMember)}
        title="Remove member"
        message={`Remove ${confirmRemoveMember?.name ?? "this member"} from the club? This action cannot be undone.`}
        confirmText="Remove"
        cancelText="Cancel"
        onConfirm={() => { if (confirmRemoveMember) removeMutation.mutate(confirmRemoveMember.userId); }}
        onCancel={() => setConfirmRemoveMember(null)}
      />
    </div>
  );
};
