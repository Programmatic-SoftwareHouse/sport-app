/**
 * "Add sport" wizard — opened from the Club Details page.
 * Skips the club-creation step; starts directly at sport creation,
 * then optionally invite, groups, roles.
 * After each step is saved the user chooses: "Exit wizard" or "Continue".
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import {
  Check, ChevronRight, Copy, Layers, Loader2,
  Mail, Plus, Share2, Shield, Trophy, Users, ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";
import { domainRolesService } from "@/services/domain-roles.service";
import { groupsService } from "@/services/groups.service";
import { sportsService } from "@/services/sports.service";
import {
  type ClubData, type SportData, type InvitedPerson, type CreatedGroup, type CreatedRole,
  type WizardStepDef,
  SPORT_TYPES,
  FieldErr,
  WizardHeader, StepPanel, StepShell, FooterRow, SavedChoiceRow,
} from "@/pages/wizard-shared";

// ─── Step definitions ─────────────────────────────────────────────────────────

const STEPS: WizardStepDef[] = [
  { num: 1, label: "Add sport",      sub: "Sport type & name" },
  { num: 2, label: "Invite members", sub: "Code or email" },
  { num: 3, label: "Create groups",  sub: "Squads & teams" },
  { num: 4, label: "Define roles",   sub: "Coaches, players…" },
];

type WizardStep = 1 | 2 | 3 | 4;

// ─── Step 1 — Add sport ───────────────────────────────────────────────────────

const step1Schema = z.object({
  name: z.string().min(2, "Sport name is required").max(100),
  type: z.string().min(1, "Select a sport type"),
  description: z.string().max(300).optional(),
});
type Step1Form = z.infer<typeof step1Schema>;

const AddSportStep = ({
  club, onClose, onContinue,
}: {
  club: ClubData;
  onClose: () => void;
  onContinue: (sport: SportData) => void;
}) => {
  const { pushToast } = useToast();
  const [saved, setSaved] = useState<SportData | null>(null);
  const form = useForm<Step1Form>({ resolver: zodResolver(step1Schema), defaultValues: { name: "", type: "", description: "" } });
  const selectedType = form.watch("type");
  const e = form.formState.errors;

  const mut = useMutation({
    mutationFn: (v: Step1Form) =>
      sportsService.createSport({ name: v.name.trim(), description: v.description?.trim() || v.name.trim(), type: v.type, clubId: club.id }),
    onSuccess: (res, v) => {
      const id = res.data?.id;
      if (!id) throw new Error("Sport ID missing.");
      const s = { id, name: v.name.trim(), type: v.type };
      setSaved(s);
      pushToast("Sport added", "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  if (saved) {
    return (
      <StepShell stepNum={1} total={4} title="Sport added" desc="What would you like to do next?"
        footer={
          <SavedChoiceRow
            label={`${saved.name} (${saved.type}) added`}
            closeLabel="Exit wizard"
            continueLabel="Continue to invite"
            onClose={onClose}
            onContinue={() => onContinue(saved)}
          />
        }>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Trophy size={26} />
          </span>
          <p className="text-lg font-bold text-gray-900">{saved.name}</p>
          <p className="text-sm text-gray-400">{saved.type} · Added to {club.name}</p>
        </div>
      </StepShell>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(v => mut.mutate(v))} className="flex flex-1 flex-col overflow-hidden">
      <StepShell stepNum={1} total={4} title="Add a sport" desc={`Adding a new sport to ${club.name}. You can add more sports later from the club details.`}
        footer={
          <FooterRow
            primary={<Button type="submit" isLoading={mut.isPending} className="gap-2 px-5">Add sport <ChevronRight size={14} /></Button>}
          />
        }>
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex items-baseline justify-between">
              <label className="text-[13px] font-semibold text-gray-700">Sport type</label>
              <span className="text-[11px] text-gray-400">2 available · more coming soon</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
              {SPORT_TYPES.map(({ type, Icon, enabled }) => {
                const isSelected = selectedType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={!enabled}
                    onClick={() => form.setValue("type", type, { shouldValidate: true })}
                    className={cn(
                      "relative flex flex-col items-center gap-2.5 rounded-2xl border px-2 py-4 text-center transition-all",
                      isSelected
                        ? "border-gray-900 bg-gray-900 shadow-lg"
                        : enabled
                        ? "border-gray-200 bg-white hover:border-gray-400 hover:shadow-sm"
                        : "cursor-not-allowed border-gray-100 bg-gray-50/60",
                    )}
                  >
                    {/* Coming soon badge */}
                    {!enabled && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-gray-100 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-gray-400">
                        Soon
                      </span>
                    )}

                    {/* Icon */}
                    <span
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl",
                        isSelected
                          ? "bg-white/15 text-white"
                          : enabled
                          ? "bg-gray-100 text-gray-700"
                          : "bg-gray-100 text-gray-300",
                      )}
                    >
                      <Icon size={22} />
                    </span>

                    {/* Label */}
                    <span
                      className={cn(
                        "text-[12px] font-semibold leading-tight",
                        isSelected ? "text-white" : enabled ? "text-gray-700" : "text-gray-400",
                      )}
                    >
                      {type}
                    </span>
                  </button>
                );
              })}
            </div>
            <FieldErr msg={e.type?.message} />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Sport name</label>
            <Input {...form.register("name")} placeholder={selectedType && selectedType !== "Other" ? `e.g. ${selectedType} — First Team` : "e.g. Main Squad"} className="h-10" />
            <FieldErr msg={e.name?.message} />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Description <span className="font-normal text-gray-400">(optional)</span></label>
            <Input {...form.register("description")} placeholder="Brief description" className="h-10" />
          </div>
        </div>
      </StepShell>
    </form>
  );
};

// ─── Step 2 — Invite members ──────────────────────────────────────────────────

const inviteSchema = z.object({
  email: z.string().email("Enter a valid email"),
  firstName: z.string().min(1, "Required"),
  lastName: z.string().min(1, "Required"),
});
type InviteForm = z.infer<typeof inviteSchema>;

const InviteStep = ({
  club, invited, setInvited, onClose, onContinue, onBack, onSkip,
}: {
  club: ClubData; invited: InvitedPerson[];
  setInvited: React.Dispatch<React.SetStateAction<InvitedPerson[]>>;
  onClose: () => void; onContinue: () => void; onBack: () => void; onSkip: () => void;
}) => {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<"code" | "email">("code");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const form = useForm<InviteForm>({ resolver: zodResolver(inviteSchema), defaultValues: { email: "", firstName: "", lastName: "" } });

  const inviteMut = useMutation({
    mutationFn: (v: InviteForm) => clubsService.inviteByEmail(club.id, { email: v.email.trim(), firstName: v.firstName.trim(), lastName: v.lastName.trim() }),
    onSuccess: (res, v) => {
      setInvited(p => [...p, { email: v.email.trim(), firstName: v.firstName.trim(), lastName: v.lastName.trim(), userId: res.data?.userId ?? null, status: "sent" }]);
      form.reset();
      pushToast(`Invite sent to ${v.email}`, "success");
    },
    onError: (err: Error, v) => {
      setInvited(p => [...p, { email: v.email.trim(), firstName: v.firstName.trim(), lastName: v.lastName.trim(), status: "error" }]);
      pushToast(err.message, "error");
    },
  });

  const copy = () => void navigator.clipboard.writeText(club.inviteCode).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });

  if (saved) {
    return (
      <StepShell stepNum={2} total={4} title="Invite members" desc="Invitations sent."
        footer={
          <SavedChoiceRow
            label={`${invited.filter(m => m.status === "sent").length} invite(s) sent`}
            closeLabel="Exit wizard"
            continueLabel="Continue to groups"
            onClose={onClose}
            onContinue={onContinue}
          />
        }>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Users size={26} />
          </span>
          <p className="text-lg font-bold text-gray-900">{invited.filter(m => m.status === "sent").length} invitation(s) sent</p>
          <p className="text-sm text-gray-400">Members can also use the invite code to join {club.name}.</p>
        </div>
      </StepShell>
    );
  }

  return (
    <StepShell stepNum={2} total={4} title="Invite members" desc="Share the invite code or send email invitations."
      footer={
        <FooterRow onBack={onBack} onSkip={onSkip}
          primary={
            <Button onClick={() => { if (invited.length > 0) setSaved(true); else onSkip(); }} className="gap-2 px-5">
              {invited.length > 0 ? <><Check size={14} /> Done inviting</> : <>Skip <ChevronRight size={14} /></>}
            </Button>
          }
        />
      }>
      <div className="space-y-5">
        <div className="flex gap-0 rounded-xl border border-gray-200 bg-gray-50 p-1">
          {([["code", Share2, "Share code"], ["email", Mail, "Email invite"]] as const).map(([id, Icon, lbl]) => (
            <button key={id} onClick={() => setTab(id as "code" | "email")}
              className={cn("flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-medium transition-all",
                tab === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800")}>
              <Icon size={13} />{lbl}
            </button>
          ))}
        </div>

        {tab === "code" && (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div className="w-full max-w-xs">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-gray-400">Club invite code</p>
              <div className="flex items-stretch gap-2">
                <div className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 py-4">
                  <span className="font-mono text-2xl font-bold tracking-[0.2em] text-gray-900">{club.inviteCode}</span>
                </div>
                <button onClick={copy}
                  className={cn("flex w-12 flex-col items-center justify-center gap-1 rounded-xl border-2 transition-all",
                    copied ? "border-emerald-300 bg-emerald-50 text-emerald-600" : "border-gray-200 bg-white text-gray-500 hover:border-gray-400")}>
                  {copied ? <Check size={16} strokeWidth={2.5} /> : <Copy size={16} />}
                  <span className="text-[10px] font-medium">{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="mt-3 text-xs text-gray-400">Members enter this in the app to join <strong className="text-gray-600">{club.name}</strong>.</p>
            </div>
          </div>
        )}

        {tab === "email" && (
          <form className="space-y-4" onSubmit={form.handleSubmit(v => inviteMut.mutate(v))}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">First name</label>
                <Input {...form.register("firstName")} placeholder="John" className="h-10" />
                <FieldErr msg={form.formState.errors.firstName?.message} />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Last name</label>
                <Input {...form.register("lastName")} placeholder="Smith" className="h-10" />
                <FieldErr msg={form.formState.errors.lastName?.message} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Email</label>
              <Input {...form.register("email")} type="email" placeholder="john@example.com" className="h-10" />
              <FieldErr msg={form.formState.errors.email?.message} />
            </div>
            <Button type="submit" isLoading={inviteMut.isPending} className="w-full gap-2"><Mail size={14} /> Send invite</Button>
          </form>
        )}

        {invited.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Sent · {invited.length}</p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {invited.map((p, i) => (
                <div key={i} className="flex items-center gap-3 bg-white px-4 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-bold text-gray-600">
                    {p.firstName[0]}{p.lastName[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-800">{p.firstName} {p.lastName}</p>
                    <p className="truncate text-[12px] text-gray-400">{p.email}</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    p.status === "sent" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500")}>
                    {p.status === "sent" ? "Sent" : "Failed"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StepShell>
  );
};

// ─── Step 3 — Groups ──────────────────────────────────────────────────────────

const GroupsStep = ({ sport, groups, setGroups, onClose, onContinue, onBack, onSkip }: {
  sport: SportData; groups: CreatedGroup[];
  setGroups: React.Dispatch<React.SetStateAction<CreatedGroup[]>>;
  onClose: () => void; onContinue: () => void; onBack: () => void; onSkip: () => void;
}) => {
  const { pushToast } = useToast();
  const [name, setName] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const add = async () => {
    setNameErr("");
    if (name.trim().length < 2) { setNameErr("Group name must be at least 2 characters"); return; }
    setBusy(true);
    try {
      const res = await groupsService.createGroup({ name: name.trim(), sportId: sport.id });
      const g = res.data;
      if (!g?.id) throw new Error("Group ID missing.");
      setGroups(p => [...p, { id: g.id, name: name.trim() }]);
      setName("");
      pushToast(`Group "${name.trim()}" created`, "success");
    } catch (err) { pushToast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setBusy(false); }
  };

  if (saved) {
    return (
      <StepShell stepNum={3} total={4} title="Create groups" desc="Groups created."
        footer={
          <SavedChoiceRow
            label={`${groups.length} group(s) created`}
            closeLabel="Exit wizard"
            continueLabel="Continue to roles"
            onClose={onClose}
            onContinue={onContinue}
          />
        }>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Layers size={26} />
          </span>
          <p className="text-lg font-bold text-gray-900">{groups.length} group(s) created</p>
          <p className="text-sm text-gray-400">Under {sport.name}</p>
        </div>
      </StepShell>
    );
  }

  return (
    <StepShell stepNum={3} total={4} title="Create groups" desc={`Organise members under ${sport.name} into squads or teams.`}
      footer={
        <FooterRow onBack={onBack} onSkip={onSkip}
          primary={
            <Button onClick={() => { if (groups.length > 0) setSaved(true); else onSkip(); }} disabled={busy} className="gap-2 px-5">
              {groups.length > 0 ? <><Check size={14} /> Done</> : <>Skip <ChevronRight size={14} /></>}
            </Button>
          }
        />
      }>
      <div className="space-y-5">
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-2.5">
          <Trophy size={13} className="shrink-0 text-gray-400" />
          <span className="text-sm text-gray-500">Groups under <strong className="text-gray-800">{sport.name}</strong></span>
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Group name</label>
          <div className="flex gap-2">
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. U-18 Squad, Coaching Staff…"
              className="h-10 flex-1" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void add(); } }} />
            <Button type="button" onClick={() => void add()} isLoading={busy} disabled={busy} className="shrink-0 gap-1.5 px-4">
              <Plus size={14} /> Add
            </Button>
          </div>
          <FieldErr msg={nameErr} />
        </div>
        {groups.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Created · {groups.length}</p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {groups.map(g => (
                <div key={g.id} className="flex items-center gap-3 bg-white px-4 py-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[11px] font-bold text-gray-500">
                    {g.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="flex-1 text-sm font-medium text-gray-800">{g.name}</span>
                  <Layers size={13} className="text-gray-300" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Layers size={32} className="text-gray-200" />
            <p className="text-sm text-gray-400">No groups yet — add your first one above.</p>
          </div>
        )}
      </div>
    </StepShell>
  );
};

// ─── Step 4 — Roles ───────────────────────────────────────────────────────────

const ROLE_SUGGESTIONS = ["Coach", "Player", "Manager", "Physio", "Assistant Coach"];

const RolesStep = ({ club, roles, setRoles, onClose, onDone, onBack }: {
  club: ClubData; roles: CreatedRole[];
  setRoles: React.Dispatch<React.SetStateAction<CreatedRole[]>>;
  onClose: () => void; onDone: () => void; onBack: () => void;
}) => {
  const { pushToast } = useToast();
  const [name, setName] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const add = async (n: string) => {
    setNameErr("");
    const t = n.trim();
    if (t.length < 2) { setNameErr("Role name must be at least 2 characters"); return; }
    if (roles.find(r => r.name.toLowerCase() === t.toLowerCase())) return;
    setBusy(true);
    try {
      await domainRolesService.createRole({ clubId: club.id, name: t, isActive: true });
      setRoles(p => [...p, { id: `r-${Date.now()}`, name: t }]);
      setName("");
      pushToast(`Role "${t}" added`, "success");
    } catch (err) { pushToast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setBusy(false); }
  };

  if (saved) {
    return (
      <StepShell stepNum={4} total={4} title="Define roles" desc="All done!"
        footer={
          <SavedChoiceRow
            label={`${roles.length} role(s) created`}
            closeLabel="Exit wizard"
            continueLabel="View club"
            onClose={onClose}
            onContinue={onDone}
          />
        }>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Shield size={26} />
          </span>
          <p className="text-lg font-bold text-gray-900">{roles.length} role(s) defined</p>
          <p className="text-sm text-gray-400">For {club.name}</p>
        </div>
      </StepShell>
    );
  }

  const remaining = ROLE_SUGGESTIONS.filter(s => !roles.find(r => r.name.toLowerCase() === s.toLowerCase()));

  return (
    <StepShell stepNum={4} total={4} title="Define roles" desc="Create roles to structure who does what in your club."
      footer={
        <FooterRow onBack={onBack}
          primary={
            <Button onClick={() => { if (roles.length > 0) setSaved(true); else onDone(); }}
              className={cn("gap-2 px-5", roles.length > 0 ? "bg-emerald-600 hover:bg-emerald-700" : "")}>
              {roles.length > 0 ? <><Check size={14} /> Done</> : "Skip & finish"}
            </Button>
          }
        />
      }>
      <div className="space-y-6">
        {remaining.length > 0 && (
          <div>
            <p className="mb-2.5 text-[13px] font-semibold text-gray-700">Quick add</p>
            <div className="flex flex-wrap gap-2">
              {remaining.map(s => (
                <button key={s} type="button" onClick={() => void add(s)} disabled={busy}
                  className="flex items-center gap-1.5 rounded-xl border border-dashed border-gray-300 px-3 py-1.5 text-[13px] text-gray-500 transition-colors hover:border-gray-500 hover:text-gray-800 disabled:opacity-40">
                  <Plus size={11} />{s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Custom role</label>
          <div className="flex gap-2">
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Captain, Goalkeeper…"
              className="h-10 flex-1" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void add(name); } }} />
            <Button type="button" onClick={() => void add(name)} isLoading={busy} disabled={busy} className="shrink-0 gap-1.5 px-4">
              <Plus size={14} /> Add
            </Button>
          </div>
          <FieldErr msg={nameErr} />
        </div>
        {roles.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Created · {roles.length}</p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {roles.map(r => (
                <div key={r.id} className="flex items-center gap-3 bg-white px-4 py-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[11px] font-bold text-gray-500">
                    {r.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="flex-1 text-sm font-medium text-gray-800">{r.name}</span>
                  <Shield size={13} className="text-gray-300" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StepShell>
  );
};

// ─── Done screen ──────────────────────────────────────────────────────────────

const DoneScreen = ({ club, sport, invited, groups, roles }: {
  club: ClubData; sport: SportData;
  invited: InvitedPerson[]; groups: CreatedGroup[]; roles: CreatedRole[];
}) => {
  const navigate    = useNavigate();
  const queryClient = useQueryClient();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-8 py-12 text-center">
      <div className="relative">
        <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-emerald-600 text-white shadow-2xl shadow-emerald-300/60">
          <Check size={38} strokeWidth={2.5} />
        </div>
        <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-base shadow-md">🏆</span>
      </div>
      <div>
        <h3 className="text-2xl font-bold tracking-tight text-gray-900">{sport.name} is ready!</h3>
        <p className="mt-1 text-sm text-gray-500">Added to {club.name} successfully.</p>
      </div>
      <div className="grid grid-cols-3 gap-3" style={{ width: "min(340px,100%)" }}>
        {[
          { icon: <Users size={18} />,  n: invited.filter(m => m.status === "sent").length, label: "Invited" },
          { icon: <Layers size={18} />, n: groups.length,  label: "Groups" },
          { icon: <Shield size={18} />, n: roles.length,   label: "Roles"  },
        ].map(item => (
          <div key={item.label} className="flex flex-col items-center gap-1.5 rounded-2xl border border-gray-200 bg-white py-5 shadow-sm">
            <span className="text-gray-400">{item.icon}</span>
            <span className="text-2xl font-bold text-gray-900">{item.n}</span>
            <span className="text-[11px] font-medium text-gray-400">{item.label}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <Link to="/clubs"><Button variant="outline" className="gap-2"><ArrowLeft size={13} /> All clubs</Button></Link>
        <Button onClick={() => { void queryClient.invalidateQueries({ queryKey: ["clubs"] }); navigate(`/clubs/${club.id}`); }}
          className="gap-2 bg-gray-900 px-7 hover:bg-gray-800">
          View {club.name} <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const AddSportWizardPage = () => {
  const { clubId } = useParams<{ clubId: string }>();
  const navigate   = useNavigate();

  const { data: clubDetails, isLoading } = useQuery({
    queryKey: ["club", clubId],
    queryFn: () => clubsService.getClubById(clubId!),
    enabled: Boolean(clubId),
  });

  const inviteCode = clubDetails?.data?.inviteCode ?? "";
  const clubName   = clubDetails?.data?.name ?? "";

  usePageTitle(clubName ? `Add sport to ${clubName}` : "Add sport");

  const [step, setStep]       = useState<WizardStep>(1);
  const [done, setDone]       = useState(false);
  const [sport, setSport]     = useState<SportData | null>(null);
  const [invited, setInvited] = useState<InvitedPerson[]>([]);
  const [groups, setGroups]   = useState<CreatedGroup[]>([]);
  const [roles, setRoles]     = useState<CreatedRole[]>([]);
  const go = (s: WizardStep) => setStep(s);
  const close = () => navigate(`/clubs/${clubId ?? ""}`);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-gray-400" />
      </div>
    );
  }

  const club: ClubData | null = clubId ? { id: clubId, name: clubName, inviteCode } : null;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      <WizardHeader steps={STEPS} current={step} done={done} />
      <div className="flex flex-1 overflow-hidden">
        <StepPanel steps={STEPS} current={step} done={done} club={club} sport={sport} />
        <main className="flex flex-1 flex-col overflow-hidden bg-white">
          {done && club && sport ? (
            <DoneScreen club={club} sport={sport} invited={invited} groups={groups} roles={roles} />
          ) : step === 1 && club ? (
            <AddSportStep
              club={club}
              onClose={close}
              onContinue={s => { setSport(s); go(2); }}
            />
          ) : step === 2 && club ? (
            <InviteStep
              club={club} invited={invited} setInvited={setInvited}
              onClose={close} onContinue={() => go(3)} onBack={() => go(1)} onSkip={() => go(3)}
            />
          ) : step === 3 && club && sport ? (
            <GroupsStep
              sport={sport} groups={groups} setGroups={setGroups}
              onClose={close} onContinue={() => go(4)} onBack={() => go(2)} onSkip={() => go(4)}
            />
          ) : step === 4 && club ? (
            <RolesStep
              club={club} roles={roles} setRoles={setRoles}
              onClose={close} onDone={() => setDone(true)} onBack={() => go(3)}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
};
