import { zodResolver } from "@hookform/resolvers/zod";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, BarChart2, Check, ChevronDown, ChevronRight, Copy, Layers, Loader2, MoreHorizontal, Pencil, Share2, Shield, Trash2, Trophy, Users, X } from "lucide-react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { env } from "@/lib/env";
import { z } from "zod";
import {
  Bar, BarChart, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/components/ui/toast";
import { useSessionStore } from "@/app/store";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";
import { sportsService } from "@/services/sports.service";
import type { CreateSportRequest, UpdateSportRequest } from "@/services/api/swagger-contract";
import type { ClubGroupDetails, ClubMemberAssignment, ClubRoleAssignment, ClubSportDetails, ClubTeamDetails } from "@/types/models";

// ─── helpers ────────────────────────────────────────────────────────────────

const countNestedGroups = (groups: ClubGroupDetails[]): number =>
  groups.reduce((total, g) => total + 1 + countNestedGroups(g.subGroups), 0);

const countNestedTeams = (groups: ClubGroupDetails[]): number =>
  groups.reduce((total, g) => total + g.teams.length + countNestedTeams(g.subGroups), 0);

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return name.slice(0, 2).toUpperCase() || "?";
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

const CHART_COLORS = ["#00338d", "#da1a2e", "#4a7fc1", "#8ab4e8", "#002244", "#c0392b"];

const createSportSchema = z.object({
  name: z.string().min(2, "Sport name is required").max(100, "Sport name is too long"),
  description: z.string().min(2, "Description is required").max(300, "Description is too long"),
  type: z.string().min(2, "Type is required").max(50, "Type is too long"),
});

const updateSportSchema = z.object({
  name: z.string().min(2, "Sport name is required").max(100, "Sport name is too long"),
  description: z.string().min(2, "Description is required").max(300, "Description is too long"),
  type: z.string().min(2, "Type is required").max(50, "Type is too long"),
  isActive: z.boolean(),
});

type CreateSportFormValues = z.infer<typeof createSportSchema>;
type UpdateSportFormValues = z.infer<typeof updateSportSchema>;

// ─── Avatar ──────────────────────────────────────────────────────────────────

const Avatar = ({ name, size = "sm" }: { name: string; size?: "sm" | "md" }) => (
  <div
    className={cn(
      "flex shrink-0 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-700",
      size === "sm" ? "h-7 w-7 text-[10px]" : "h-8 w-8 text-[11px]",
    )}
  >
    {getInitials(name)}
  </div>
);

// ─── Invite banner ────────────────────────────────────────────────────────────

const InviteBanner = ({ inviteCode, isEmpty }: { inviteCode: string; isEmpty: boolean }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(inviteCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center gap-5 py-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-900 text-white">
          <Users size={24} />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-800">No members yet</p>
          <p className="mt-0.5 text-xs text-gray-400">Share the invite code below to bring people in.</p>
        </div>

        <div className="w-full max-w-sm rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5">
          <div className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            <Share2 size={11} />
            Club invite code
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5">
              <span className="font-mono text-base font-bold tracking-widest text-gray-900">{inviteCode}</span>
            </div>
            <button
              onClick={handleCopy}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-all",
                copied
                  ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                  : "border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:bg-gray-100 hover:text-gray-700",
              )}
              title="Copy invite code"
            >
              {copied ? <Check size={15} strokeWidth={2.5} /> : <Copy size={15} />}
            </button>
          </div>
          <p className="mt-2.5 text-[11px] text-gray-400">
            Members can use this code to join the club in the app.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white">
        <Share2 size={13} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Invite code</p>
        <p className="font-mono text-sm font-bold tracking-widest text-gray-900">{inviteCode}</p>
      </div>
      <button
        onClick={handleCopy}
        className={cn(
          "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-all",
          copied
            ? "border-emerald-200 bg-emerald-50 text-emerald-600"
            : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-100 hover:text-gray-800",
        )}
        title="Copy invite code"
      >
        {copied ? <Check size={12} strokeWidth={2.5} /> : <Copy size={12} />}
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
};

// ─── Members table ────────────────────────────────────────────────────────────

const MembersTable = ({ members, inviteCode }: { members: ClubMemberAssignment[]; inviteCode: string }) => {
  if (members.length === 0) return <InviteBanner inviteCode={inviteCode} isEmpty />;

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Name</th>
              <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Email</th>
              <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {members.map((m) => (
              <tr key={m.userId} className="hover:bg-gray-50/60">
                <td className="py-2.5 pr-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={m.userName} />
                    <span className="font-medium text-gray-800">{m.userName}</span>
                  </div>
                </td>
                <td className="py-2.5 pr-4 text-gray-500">{m.email}</td>
                <td className="py-2.5 text-gray-400">{formatDate(m.assignedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InviteBanner inviteCode={inviteCode} isEmpty={false} />
    </div>
  );
};

// ─── Roles table ──────────────────────────────────────────────────────────────

const RolesTable = ({ roles }: { roles: ClubRoleAssignment[] }) => {
  if (roles.length === 0)
    return (
      <div className="flex flex-col items-center gap-1 py-10 text-center">
        <Shield size={28} className="text-gray-200" />
        <p className="mt-2 text-sm font-medium text-gray-500">No roles assigned</p>
        <p className="text-xs text-gray-400">Roles assigned to this sport will appear here.</p>
      </div>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Name</th>
            <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Role</th>
            <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Email</th>
            <th className="pb-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400">Since</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {roles.map((r, i) => (
            <tr key={`${r.userId}-${r.roleId}-${i}`} className="hover:bg-gray-50/60">
              <td className="py-2.5 pr-4">
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.userName} />
                  <span className="font-medium text-gray-800">{r.userName}</span>
                </div>
              </td>
              <td className="py-2.5 pr-4">
                <span className="rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600">
                  {r.roleDisplayName || r.roleName}
                </span>
              </td>
              <td className="py-2.5 pr-4 text-gray-500">{r.email}</td>
              <td className="py-2.5 text-gray-400">{formatDate(r.assignedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ─── Team row (expandable) ────────────────────────────────────────────────────

const TeamRow = ({ team }: { team: ClubTeamDetails }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-gray-50"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-gray-100 text-[9px] font-bold text-gray-500">
            {getInitials(team.name)}
          </div>
          <span className="text-sm font-medium text-gray-800">{team.name}</span>
          {!team.isActive && (
            <span className="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] text-gray-400">Inactive</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span>{team.members.length} member{team.members.length !== 1 ? "s" : ""}</span>
          {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </div>
      </button>

      {open && (
        <div className="border-t border-gray-100 bg-gray-50/40 px-4 py-3">
          {team.members.length === 0 ? (
            <p className="text-xs text-gray-400">No members in this team.</p>
          ) : (
            <div className="space-y-2">
              {team.members.map((m) => (
                <div key={m.userId} className="flex items-center gap-2">
                  <Avatar name={m.userName} size="sm" />
                  <span className="text-sm text-gray-700">{m.userName}</span>
                  <span className="ml-auto text-xs text-gray-400">{m.email}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Group row (expandable, recursive) ───────────────────────────────────────

const GroupRow = ({ group, depth = 0 }: { group: ClubGroupDetails; depth?: number }) => {
  const [open, setOpen] = useState(false);
  const hasChildren = group.teams.length > 0 || group.subGroups.length > 0 || group.members.length > 0;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-gray-200 bg-white", depth > 0 && "ml-2")}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[9px] font-bold text-gray-500">
          {getInitials(group.name)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-800">{group.name}</span>
            {!group.isActive && (
              <span className="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] text-gray-400">Inactive</span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-gray-400">
            {group.members.length} members · {group.teams.length} teams
            {group.subGroups.length > 0 && ` · ${group.subGroups.length} sub-groups`}
          </p>
        </div>
        {hasChildren && (
          <span className="shrink-0 text-gray-300">{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
        )}
      </button>

      {open && hasChildren && (
        <div className="space-y-3 border-t border-gray-100 bg-gray-50/30 p-4">
          {group.members.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Members</p>
              <div className="space-y-1.5">
                {group.members.map((m) => (
                  <div key={m.userId} className="flex items-center gap-2 rounded-md py-0.5">
                    <Avatar name={m.userName} size="sm" />
                    <span className="text-sm text-gray-700">{m.userName}</span>
                    <span className="ml-auto text-xs text-gray-400">{m.email}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {group.teams.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Teams</p>
              <div className="space-y-2">
                {group.teams.map((team) => <TeamRow key={team.id} team={team} />)}
              </div>
            </div>
          )}
          {group.subGroups.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Sub-groups</p>
              <div className="space-y-2">
                {group.subGroups.map((sg) => <GroupRow key={sg.id} group={sg} depth={depth + 1} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Groups panel ─────────────────────────────────────────────────────────────

const GroupsPanel = ({ groups }: { groups: ClubGroupDetails[] }) => {
  if (groups.length === 0)
    return (
      <div className="flex flex-col items-center gap-1 py-10 text-center">
        <Layers size={28} className="text-gray-200" />
        <p className="mt-2 text-sm font-medium text-gray-500">No groups yet</p>
        <p className="text-xs text-gray-400">Groups created in this sport will appear here.</p>
      </div>
    );
  return (
    <div className="space-y-2.5">
      {groups.map((g) => <GroupRow key={g.id} group={g} />)}
    </div>
  );
};

// ─── Sport card ───────────────────────────────────────────────────────────────

type Tab = "members" | "roles" | "groups";

type SportCardProps = {
  sport: ClubSportDetails;
  inviteCode: string;
  onEdit: (sport: ClubSportDetails) => void;
  onDelete: (sport: ClubSportDetails) => void;
  isDeleting: boolean;
};

const SportCard = ({ sport, inviteCode, onEdit, onDelete, isDeleting }: SportCardProps) => {
  const [activeTab, setActiveTab] = useState<Tab>("members");
  const [showReport, setShowReport] = useState(false);

  const totalGroups = countNestedGroups(sport.groups);
  const totalTeams = countNestedTeams(sport.groups);

  const compositionData = [
    { name: "Members", value: sport.members.length },
    { name: "Roles", value: sport.roles.length },
    { name: "Groups", value: totalGroups },
    { name: "Teams", value: totalTeams },
  ].filter((d) => d.value > 0);

  const groupBarData = sport.groups.map((g) => ({
    name: g.name.length > 14 ? g.name.slice(0, 14) + "…" : g.name,
    Teams: g.teams.length,
    Members: g.members.length,
  }));

  const hasCompositionData = compositionData.length > 0;
  const hasGroupData = groupBarData.length > 0;

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "members", label: "Members", count: sport.members.length },
    { id: "roles",   label: "Roles",   count: sport.roles.length   },
    { id: "groups",  label: "Groups",  count: totalGroups           },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      {/* Header */}
      <div className="px-6 py-5">
        <div className="flex items-start justify-between gap-3">
          {/* Sport identity */}
          <div className="flex items-start gap-3.5">
            <div className={cn(
              "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold",
              sport.isActive ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-400",
            )}>
              {getInitials(sport.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-semibold text-gray-900">{sport.name}</h3>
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
                <p className="mt-0.5 text-sm text-gray-500">{sport.description}</p>
              )}
              {/* Inline stat row — no cards, just plain text */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-gray-400">
                <span><span className="font-semibold text-gray-700">{sport.members.length}</span> Members</span>
                <span><span className="font-semibold text-gray-700">{sport.roles.length}</span> Roles</span>
                <span><span className="font-semibold text-gray-700">{totalGroups}</span> Groups</span>
                <span><span className="font-semibold text-gray-700">{totalTeams}</span> Teams</span>
              </div>
            </div>
          </div>

          {/* Actions menu */}
          <Menu as="div" className="relative shrink-0">
            <MenuButton className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none">
              <MoreHorizontal size={16} />
            </MenuButton>
            <MenuItems
              anchor="bottom end"
              className="z-30 mt-1 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg focus:outline-none"
            >
              <div className="p-1">
                <MenuItem>
                  {({ focus }) => (
                    <button
                      onClick={() => setShowReport((v) => !v)}
                      className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-gray-600", focus && "bg-gray-50")}
                    >
                      <BarChart2 size={14} className="text-gray-400" />
                      {showReport ? "Hide report" : "View report"}
                    </button>
                  )}
                </MenuItem>
                <div className="my-1 border-t border-gray-100" />
                <MenuItem>
                  {({ focus }) => (
                    <button
                      onClick={() => onEdit(sport)}
                      className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-gray-600", focus && "bg-gray-50")}
                    >
                      <Pencil size={14} className="text-gray-400" />
                      Edit sport
                    </button>
                  )}
                </MenuItem>
                <div className="my-1 border-t border-gray-100" />
                <MenuItem>
                  {({ focus }) => (
                    <button
                      onClick={() => onDelete(sport)}
                      className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600", focus && "bg-red-50")}
                    >
                      {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      Delete sport
                    </button>
                  )}
                </MenuItem>
              </div>
            </MenuItems>
          </Menu>
        </div>
      </div>

      {/* Analytics panel */}
      {showReport && (hasCompositionData || hasGroupData) && (
        <div className="border-t border-gray-100 bg-gray-50/50">
          <div className="flex items-center justify-between px-6 py-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
              <BarChart2 size={13} />
              Analytics
            </span>
            <button onClick={() => setShowReport(false)} className="rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600">
              <X size={14} />
            </button>
          </div>
          <div className={cn(
            "grid border-t border-gray-100",
            hasCompositionData && hasGroupData ? "grid-cols-1 divide-y divide-gray-100 md:grid-cols-2 md:divide-x md:divide-y-0" : "grid-cols-1",
          )}>
            {hasCompositionData && (
              <div className="p-6">
                <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">Composition</p>
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width={120} height={120}>
                    <PieChart>
                      <Pie data={compositionData} cx="50%" cy="50%" innerRadius={32} outerRadius={52} paddingAngle={3} dataKey="value" strokeWidth={0}>
                        {compositionData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 space-y-2">
                    {compositionData.map((item, i) => (
                      <div key={item.name} className="flex items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="flex-1 text-xs text-gray-500">{item.name}</span>
                        <span className="text-xs font-semibold text-gray-800">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {hasGroupData && (
              <div className="p-6">
                <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">Groups breakdown</p>
                <ResponsiveContainer width="100%" height={140}>
                  <BarChart data={groupBarData} barSize={10} barCategoryGap="40%" margin={{ top: 4, right: 4, bottom: 0, left: -8 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} width={20} />
                    <Tooltip contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: "12px" }} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                    <Bar dataKey="Teams" fill="#00338d" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Members" fill="#da1a2e" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#00338d]" /><span className="text-[11px] text-gray-400">Teams</span></div>
                  <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#da1a2e]" /><span className="text-[11px] text-gray-400">Members</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-t border-gray-100">
        <div className="flex px-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative flex items-center gap-1.5 px-3 py-3 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "text-gray-900 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gray-900"
                  : "text-gray-400 hover:text-gray-700",
              )}
            >
              {tab.label}
              <span className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                activeTab === tab.id ? "bg-gray-100 text-gray-700" : "bg-gray-100 text-gray-400",
              )}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
        <div className="border-t border-gray-100 p-5">
          {activeTab === "members" && <MembersTable members={sport.members} inviteCode={inviteCode} />}
          {activeTab === "roles"   && <RolesTable roles={sport.roles}     />}
          {activeTab === "groups"  && <GroupsPanel groups={sport.groups}  />}
        </div>
      </div>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ClubDetailsPage = () => {
  const { clubId } = useParams<{ clubId: string }>();
  const navigate = useNavigate();
  usePageTitle("Club Details");

  // In fixed-tenant mode, block access to any club other than the locked one.
  if (env.clubId && clubId !== env.clubId) return <Navigate to="/settings" replace />;
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const setSelectedSportId = useSessionStore((state) => state.setSelectedSportId);
  const [isCreateSportModalOpen, setIsCreateSportModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ClubSportDetails | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClubSportDetails | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");

  const createSportForm = useForm<CreateSportFormValues>({
    resolver: zodResolver(createSportSchema),
    defaultValues: { name: "", description: "", type: "Soccer" },
  });
  const updateSportForm = useForm<UpdateSportFormValues>({
    resolver: zodResolver(updateSportSchema),
    defaultValues: { name: "", description: "", type: "Soccer", isActive: true },
  });

  const clubDetailsQuery = useQuery({
    queryKey: ["clubs", "details", clubId],
    queryFn: () => clubsService.getClubById(clubId!),
    enabled: Boolean(clubId),
  });

  const createSportMutation = useMutation({
    mutationFn: (values: CreateSportFormValues) =>
      sportsService.createSport({ name: values.name.trim(), description: values.description.trim(), type: values.type.trim(), clubId: clubId! } satisfies CreateSportRequest),
    onSuccess: (response) => {
      pushToast(response.message ?? "Sport created successfully", "success");
      setIsCreateSportModalOpen(false);
      createSportForm.reset({ name: "", description: "", type: "Soccer" });
      void queryClient.invalidateQueries({ queryKey: ["clubs", "details", clubId] });
      void queryClient.invalidateQueries({ queryKey: ["clubs", "list"] });
      void queryClient.invalidateQueries({ queryKey: ["sports", "list"] });
    },
    onError: (error: Error) => { pushToast(error.message, "error"); },
  });

  const deleteSportMutation = useMutation({
    mutationFn: (sportId: string) => sportsService.deleteSport(sportId),
    onSuccess: (response, deletedSportId) => {
      if (selectedSportId === deletedSportId) {
        const next = clubDetailsQuery.data?.data.sports.find((s) => s.id !== deletedSportId)?.id ?? null;
        setSelectedSportId(next);
      }
      pushToast(response.message ?? "Sport deleted successfully", "success");
      setDeleteTarget(null);
      setDeleteConfirmInput("");
      void queryClient.invalidateQueries({ queryKey: ["clubs", "details", clubId] });
      void queryClient.invalidateQueries({ queryKey: ["clubs", "list"] });
      void queryClient.invalidateQueries({ queryKey: ["sports", "list"] });
    },
    onError: (error: Error) => { pushToast(error.message, "error"); },
  });

  const updateSportMutation = useMutation({
    mutationFn: (values: UpdateSportFormValues) =>
      sportsService.updateSport(editTarget!.id, { name: values.name.trim(), description: values.description.trim(), type: values.type.trim(), isActive: values.isActive } satisfies UpdateSportRequest),
    onSuccess: (response) => {
      pushToast(response.message ?? "Sport updated successfully", "success");
      setEditTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["clubs", "details", clubId] });
      void queryClient.invalidateQueries({ queryKey: ["clubs", "list"] });
      void queryClient.invalidateQueries({ queryKey: ["sports", "list"] });
    },
    onError: (error: Error) => { pushToast(error.message, "error"); },
  });

  if (!clubId) return <EmptyState title="Invalid club" description="Club ID is missing from URL." />;
  if (clubDetailsQuery.isLoading) return <PageLoader label="Loading club details..." />;
  if (clubDetailsQuery.isError || !clubDetailsQuery.data?.data)
    return <EmptyState title="Failed to load club details" description="Please try again." />;

  const club = clubDetailsQuery.data.data;
  const totalMembers = club.sports.reduce((sum, s) => sum + s.members.length, 0);
  const totalGroups  = club.sports.reduce((sum, s) => sum + countNestedGroups(s.groups), 0);
  const totalTeams   = club.sports.reduce((sum, s) => sum + countNestedTeams(s.groups), 0);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-9 text-white">
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }} />
        <div className="relative">
          {/* Top row */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg font-bold text-white">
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
              <Link to="/clubs">
                <Button className="h-9 gap-2 border border-white/20 bg-white/10 text-white hover:bg-white/20">
                  <ArrowLeft size={14} />
                  Back
                </Button>
              </Link>
              <Button
                className="h-9 gap-2 bg-[var(--color-secondary)] font-semibold text-white hover:bg-[#be1727]"
                onClick={() => navigate(`/clubs/${clubId}/sports/new`)}
              >
                Add sport
              </Button>
            </div>
          </div>

          {/* Stats row — plain numbers, no cards */}
          <div className="mt-7 flex flex-wrap items-center gap-8 border-t border-white/10 pt-6">
            {[
              { label: "Sports",  value: club.sports.length, icon: <Trophy size={13} /> },
              { label: "Members", value: totalMembers,        icon: <Users  size={13} /> },
              { label: "Groups",  value: totalGroups,         icon: <Layers size={13} /> },
              { label: "Teams",   value: totalTeams,          icon: <Shield size={13} /> },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <div className="mt-0.5 flex items-center gap-1 text-[12px] text-white/40">
                  {s.icon}
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sports */}
      {club.sports.length === 0 ? (
        <EmptyState title="No sports" description="This club has no sports configured yet." />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-500">Sports <span className="ml-1 font-normal text-gray-400">({club.sports.length})</span></h2>
          </div>
          {club.sports.map((sport) => (
            <SportCard
              key={sport.id}
              sport={sport}
              inviteCode={club.inviteCode}
              onEdit={(t) => {
                setEditTarget(t);
                updateSportForm.reset({ name: t.name, description: t.description ?? "", type: "Soccer", isActive: t.isActive });
              }}
              onDelete={(t) => setDeleteTarget(t)}
              isDeleting={deleteSportMutation.isPending && deleteTarget?.id === sport.id}
            />
          ))}
        </div>
      )}

      {/* Create sport modal */}
      <Modal isOpen={isCreateSportModalOpen} onClose={() => setIsCreateSportModalOpen(false)} title="Add sport" description="Add a new sport under this club.">
        <form className="space-y-3" onSubmit={createSportForm.handleSubmit((v) => createSportMutation.mutate(v))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <Input {...createSportForm.register("name")} />
            {createSportForm.formState.errors.name && <p className="mt-1 text-xs text-[var(--color-secondary)]">{createSportForm.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Input {...createSportForm.register("description")} />
            {createSportForm.formState.errors.description && <p className="mt-1 text-xs text-[var(--color-secondary)]">{createSportForm.formState.errors.description.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <Input placeholder="Soccer" {...createSportForm.register("type")} />
            {createSportForm.formState.errors.type && <p className="mt-1 text-xs text-[var(--color-secondary)]">{createSportForm.formState.errors.type.message}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsCreateSportModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createSportMutation.isPending}>Add sport</Button>
          </div>
        </form>
      </Modal>

      {/* Edit sport modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => { if (updateSportMutation.isPending) return; setEditTarget(null); }}
        title="Edit sport"
        description={editTarget ? `Editing ${editTarget.name}` : undefined}
      >
        <form className="space-y-3" onSubmit={updateSportForm.handleSubmit((v) => updateSportMutation.mutate(v))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <Input {...updateSportForm.register("name")} />
            {updateSportForm.formState.errors.name && <p className="mt-1 text-xs text-[var(--color-secondary)]">{updateSportForm.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Input {...updateSportForm.register("description")} />
            {updateSportForm.formState.errors.description && <p className="mt-1 text-xs text-[var(--color-secondary)]">{updateSportForm.formState.errors.description.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <Input {...updateSportForm.register("type")} />
            {updateSportForm.formState.errors.type && <p className="mt-1 text-xs text-[var(--color-secondary)]">{updateSportForm.formState.errors.type.message}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300" {...updateSportForm.register("isActive")} />
            Active sport
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)} disabled={updateSportMutation.isPending}>Cancel</Button>
            <Button type="submit" isLoading={updateSportMutation.isPending}>Save changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete sport modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => { if (deleteSportMutation.isPending) return; setDeleteTarget(null); setDeleteConfirmInput(""); }}
        title="Delete sport"
        description={deleteTarget ? `Type "${deleteTarget.name}" to confirm.` : undefined}
      >
        {deleteTarget && (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">This action cannot be undone. The sport and its nested data will be removed.</p>
            <div>
              <label className="mb-1 block text-sm font-medium">Confirm sport name</label>
              <Input value={deleteConfirmInput} onChange={(e) => setDeleteConfirmInput(e.target.value)} placeholder={deleteTarget.name} />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => { setDeleteTarget(null); setDeleteConfirmInput(""); }} disabled={deleteSportMutation.isPending}>Cancel</Button>
              <Button type="button" variant="danger" isLoading={deleteSportMutation.isPending} disabled={deleteConfirmInput.trim() !== deleteTarget.name} onClick={() => deleteSportMutation.mutate(deleteTarget.id)}>
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
