import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Check, ChevronRight, Copy, Layers, Mail, Plus, Share2, Shield, Trophy, Users, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";
import { domainRolesService } from "@/services/domain-roles.service";
import { groupsService } from "@/services/groups.service";
import { sportsService } from "@/services/sports.service";
import type { CreateClubRequest } from "@/services/api/swagger-contract";
import {
  type WizardStepDef,
  type ClubData, type SportData, type InvitedPerson, type CreatedGroup, type CreatedRole,
  SPORT_TYPES,
  CurrencyCombobox, CountryCombobox, FormatPicker, ColorSwatch, FieldErr,
  WizardHeader, StepPanel, StepShell, FooterRow,
} from "@/pages/wizard-shared";

// ─── Step definitions ─────────────────────────────────────────────────────────

const STEPS: WizardStepDef[] = [
  { num: 1, label: "Club details",   sub: "Name, branding & settings" },
  { num: 2, label: "Add sport",      sub: "Your first sport" },
  { num: 3, label: "Invite members", sub: "Code or email" },
  { num: 4, label: "Create groups",  sub: "Squads & teams" },
  { num: 5, label: "Define roles",   sub: "Coaches, players…" },
];

type WizardStep = 1 | 2 | 3 | 4 | 5;

// ─── Step 1 — Club details ────────────────────────────────────────────────────

const HEX_RE    = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const DOMAIN_RE = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,})+$/;
const SUB_RE    = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

const step1Schema = z.object({
  name: z.string().min(2, "Required").max(100),
  description: z.string().min(2, "Required").max(500),
  country: z.string().min(1, "Select a country"),
  currencyCode: z.string().min(3, "Select a currency"),
  resourceImageMaxCount: z.number().int().min(1).max(1000),
  resourceImageAllowedFormats: z.string().min(1, "Select at least one format"),
  resourceImageMaxSizeMb: z.number().min(1).max(500),
  mainColor: z.string().regex(HEX_RE, "Invalid hex"),
  secondColor: z.string().regex(HEX_RE, "Invalid hex"),
  domainName: z.string().min(1, "Required").regex(DOMAIN_RE, "e.g. myclub.com"),
  subdomainName: z.string().min(1, "Required").regex(SUB_RE, "Letters, numbers, hyphens only"),
});
type Step1Form = z.infer<typeof step1Schema>;

const Step1 = ({ onDone }: { onDone: (c: ClubData) => void }) => {
  const { pushToast } = useToast();
  const form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      name: "", description: "", country: "", currencyCode: "",
      resourceImageMaxCount: 100, resourceImageAllowedFormats: "jpg,png,webp",
      resourceImageMaxSizeMb: 10, mainColor: "#00338d", secondColor: "#da1a2e",
      domainName: "", subdomainName: "",
    },
  });
  const e = form.formState.errors;

  const mut = useMutation({
    mutationFn: async (v: Step1Form) => {
      const res = await clubsService.createClub({
        name: v.name.trim(), description: v.description.trim(),
        currencyCode: v.currencyCode.trim(),
        resourceImageMaxCount: v.resourceImageMaxCount,
        resourceImageAllowedFormats: v.resourceImageAllowedFormats.trim(),
        resourceImageMaxSizeMb: v.resourceImageMaxSizeMb,
        mainColor: v.mainColor.trim(), secondColor: v.secondColor.trim(),
        domainName: v.domainName.trim(), subdomainName: v.subdomainName.trim(),
        country: v.country.trim() || null,
      } satisfies CreateClubRequest);
      const id = res.data?.id;
      if (!id) throw new Error("Club created but ID missing.");
      const details = await clubsService.getClubById(id);
      return { id, name: v.name.trim(), inviteCode: details.data?.inviteCode ?? "" };
    },
    onSuccess: club => onDone(club),
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  return (
    <form onSubmit={form.handleSubmit(v => mut.mutate(v))} className="flex flex-1 flex-col overflow-hidden">
      <StepShell stepNum={1} total={5} title="Set up your club" desc="Enter your club's name, branding, and configuration."
        footer={
          <FooterRow primary={
            <Button type="submit" isLoading={mut.isPending} className="gap-2 px-5">
              Create club <ChevronRight size={14} />
            </Button>
          } />
        }>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Club name</label>
              <Input {...form.register("name")} placeholder="e.g. FC Champions" className="h-10" />
              <FieldErr msg={e.name?.message} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Description</label>
              <Input {...form.register("description")} placeholder="What's this club about?" className="h-10" />
              <FieldErr msg={e.description?.message} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Country</label>
              <Controller control={form.control} name="country"
                render={({ field }) => (
                  <CountryCombobox value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={Boolean(e.country)} />
                )} />
              <FieldErr msg={e.country?.message} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Currency</label>
              <Controller control={form.control} name="currencyCode"
                render={({ field }) => (
                  <CurrencyCombobox value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={Boolean(e.currencyCode)} />
                )} />
              <FieldErr msg={e.currencyCode?.message} />
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <p className="mb-3 text-[13px] font-semibold text-gray-600">Image settings</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] text-gray-500">Max count</label>
                <Input type="number" {...form.register("resourceImageMaxCount", { valueAsNumber: true })} className="h-9 bg-white text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-gray-500">Max size (MB)</label>
                <Input type="number" {...form.register("resourceImageMaxSizeMb", { valueAsNumber: true })} className="h-9 bg-white text-sm" />
              </div>
            </div>
            <div className="mt-3">
              <label className="mb-2 block text-[12px] text-gray-500">Allowed formats</label>
              <Controller control={form.control} name="resourceImageAllowedFormats"
                render={({ field }) => <FormatPicker value={field.value} onChange={field.onChange} />} />
              <FieldErr msg={e.resourceImageAllowedFormats?.message} />
            </div>
          </div>

          <div>
            <p className="mb-3 text-[13px] font-semibold text-gray-700">Brand colours</p>
            <div className="grid grid-cols-2 gap-3">
              <Controller control={form.control} name="mainColor"
                render={({ field }) => <ColorSwatch label="Main colour" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />
              <Controller control={form.control} name="secondColor"
                render={({ field }) => <ColorSwatch label="Secondary colour" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />
            </div>
          </div>

          <div>
            <p className="mb-3 text-[13px] font-semibold text-gray-700">Domain</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] text-gray-500">Custom domain</label>
                <Input {...form.register("domainName")} placeholder="myclub.com" className="h-9 text-sm" />
                <FieldErr msg={e.domainName?.message} />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-gray-500">Subdomain</label>
                <div className="flex items-center">
                  <Input {...form.register("subdomainName")} placeholder="myclub" className="h-9 rounded-r-none text-sm" />
                  <span className="flex h-9 shrink-0 items-center rounded-r-lg border border-l-0 border-gray-200 bg-gray-50 px-2.5 text-[11px] text-gray-400 select-none">
                    .sportsplus.app
                  </span>
                </div>
                <FieldErr msg={e.subdomainName?.message} />
              </div>
            </div>
          </div>
        </div>
      </StepShell>
    </form>
  );
};

// ─── Step 2 — Add sport ───────────────────────────────────────────────────────

const step2Schema = z.object({
  name: z.string().min(2, "Sport name is required").max(100),
  type: z.string().min(1, "Select a sport type"),
  description: z.string().max(300).optional(),
});
type Step2Form = z.infer<typeof step2Schema>;

const Step2 = ({ club, onDone, onBack }: { club: ClubData; onDone: (s: SportData) => void; onBack: () => void }) => {
  const { pushToast } = useToast();
  const form = useForm<Step2Form>({ resolver: zodResolver(step2Schema), defaultValues: { name: "", type: "", description: "" } });
  const selectedType = form.watch("type");
  const e = form.formState.errors;

  const mut = useMutation({
    mutationFn: (v: Step2Form) =>
      sportsService.createSport({ name: v.name.trim(), description: v.description?.trim() || v.name.trim(), type: v.type, clubId: club.id }),
    onSuccess: (res, v) => {
      const id = res.data?.id;
      if (!id) throw new Error("Sport ID missing.");
      onDone({ id, name: v.name.trim(), type: v.type });
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  return (
    <form onSubmit={form.handleSubmit(v => mut.mutate(v))} className="flex flex-1 flex-col overflow-hidden">
      <StepShell stepNum={2} total={5} title="Add your first sport" desc="Sports organise your members, groups, and matches. You can add more later."
        footer={<FooterRow onBack={onBack} primary={<Button type="submit" isLoading={mut.isPending} className="gap-2 px-5">Add sport <ChevronRight size={14} /></Button>} />}>
        <div className="space-y-6">
          <div>
            <label className="mb-3 block text-[13px] font-semibold text-gray-700">Sport type</label>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
              {SPORT_TYPES.map(({ type, Icon, enabled }) => {
                const isSelected = selectedType === type;
                return (
                  <button key={type} type="button" disabled={!enabled}
                    onClick={() => form.setValue("type", type, { shouldValidate: true })}
                    className={cn(
                      "relative flex flex-col items-center gap-2.5 rounded-2xl border px-2 py-4 text-center transition-all",
                      isSelected ? "border-gray-900 bg-gray-900 shadow-lg"
                        : enabled ? "border-gray-200 bg-white hover:border-gray-400 hover:shadow-sm"
                        : "cursor-not-allowed border-gray-100 bg-gray-50/60",
                    )}>
                    {!enabled && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-gray-100 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-gray-400">Soon</span>
                    )}
                    <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl",
                      isSelected ? "bg-white/15 text-white" : enabled ? "bg-gray-100 text-gray-700" : "bg-gray-100 text-gray-300")}>
                      <Icon size={22} />
                    </span>
                    <span className={cn("text-[12px] font-semibold leading-tight",
                      isSelected ? "text-white" : enabled ? "text-gray-700" : "text-gray-400")}>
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

// ─── Step 3 — Invite members ──────────────────────────────────────────────────

const inviteSchema = z.object({
  email: z.string().email("Enter a valid email"),
  firstName: z.string().min(1, "Required"),
  lastName: z.string().min(1, "Required"),
});
type InviteForm = z.infer<typeof inviteSchema>;

const Step3 = ({ club, invited, setInvited, onDone, onBack, onSkip }: {
  club: ClubData; invited: InvitedPerson[];
  setInvited: React.Dispatch<React.SetStateAction<InvitedPerson[]>>;
  onDone: () => void; onBack: () => void; onSkip: () => void;
}) => {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<"code" | "email">("code");
  const [copied, setCopied] = useState(false);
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

  return (
    <StepShell stepNum={3} total={5} title="Invite your members" desc="Share the club invite code or send email invitations directly."
      footer={<FooterRow onBack={onBack} onSkip={onSkip} primary={<Button onClick={onDone} className="gap-2 px-5">Continue <ChevronRight size={14} /></Button>} />}>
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

// ─── Step 4 — Groups ──────────────────────────────────────────────────────────

const Step4 = ({ sport, groups, setGroups, onDone, onBack, onSkip }: {
  sport: SportData; groups: CreatedGroup[];
  setGroups: React.Dispatch<React.SetStateAction<CreatedGroup[]>>;
  onDone: () => void; onBack: () => void; onSkip: () => void;
}) => {
  const { pushToast } = useToast();
  const [name, setName]               = useState("");
  const [parentGroupId, setParentGroupId] = useState("");
  const [nameErr, setNameErr]         = useState("");
  const [busy, setBusy]               = useState(false);

  const add = async () => {
    setNameErr("");
    if (name.trim().length < 2) { setNameErr("Group name must be at least 2 characters"); return; }
    setBusy(true);
    try {
      const res = await groupsService.createGroup({
        name: name.trim(), sportId: sport.id,
        parentGroupId: parentGroupId || null,
      });
      const g = res.data;
      if (!g?.id) throw new Error("Group ID missing.");
      setGroups(p => [...p, { id: g.id, name: name.trim(), parentGroupId: parentGroupId || null }]);
      setName("");
      setParentGroupId("");
      pushToast(`Group "${name.trim()}" created`, "success");
    } catch (err) { pushToast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setBusy(false); }
  };

  // Recursive tree renderer
  const renderGroup = (g: CreatedGroup, depth = 0): React.ReactNode => {
    const children = groups.filter(c => c.parentGroupId === g.id);
    return (
      <React.Fragment key={g.id}>
        <div
          className="flex items-center gap-3 bg-white py-3 pr-4"
          style={{ paddingLeft: `${depth * 20 + 16}px` }}
        >
          {depth > 0 && <span className="shrink-0 text-[13px] text-gray-300 select-none">└</span>}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[11px] font-bold text-gray-500">
            {g.name.slice(0, 2).toUpperCase()}
          </div>
          <span className="flex-1 text-sm font-medium text-gray-800">{g.name}</span>
          {depth > 0 && <span className="text-[11px] text-gray-400">sub-group</span>}
          <Layers size={13} className="shrink-0 text-gray-300" />
        </div>
        {children.map(child => renderGroup(child, depth + 1))}
      </React.Fragment>
    );
  };

  const rootGroups = groups.filter(g => !g.parentGroupId);

  return (
    <StepShell stepNum={4} total={5} title="Create groups" desc={`Organise members under ${sport.name} into squads, teams, or departments.`}
      footer={<FooterRow onBack={onBack} onSkip={onSkip} primary={<Button onClick={onDone} disabled={groups.length === 0} className="gap-2 px-5">Continue <ChevronRight size={14} /></Button>} />}>
      <div className="space-y-5">
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-2.5">
          <Trophy size={13} className="shrink-0 text-gray-400" />
          <span className="text-sm text-gray-500">Groups under <strong className="text-gray-800">{sport.name}</strong></span>
        </div>

        {/* Add group form */}
        <div className="space-y-3">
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

          {/* Parent selector — only visible once there's at least one group */}
          {groups.length > 0 && (
            <div>
              <label className="mb-1 block text-[12px] text-gray-500">
                Under group <span className="text-gray-400">(optional)</span>
              </label>
              <select
                value={parentGroupId}
                onChange={e => setParentGroupId(e.target.value)}
                className="h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-100"
              >
                <option value="">— Top-level group —</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Group tree */}
        {groups.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Created · {groups.length}</p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {rootGroups.map(g => renderGroup(g))}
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

// ─── Step 5 — Roles ───────────────────────────────────────────────────────────

const ROLE_SUGGESTIONS = ["Coach", "Player", "Manager", "Physio", "Assistant Coach"];

const Step5 = ({ club, roles, setRoles, onDone, onBack, onSkip }: {
  club: ClubData; roles: CreatedRole[];
  setRoles: React.Dispatch<React.SetStateAction<CreatedRole[]>>;
  onDone: () => void; onBack: () => void; onSkip: () => void;
}) => {
  const { pushToast } = useToast();
  const [name, setName] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [busy, setBusy] = useState(false);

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

  const remaining = ROLE_SUGGESTIONS.filter(s => !roles.find(r => r.name.toLowerCase() === s.toLowerCase()));

  return (
    <StepShell stepNum={5} total={5} title="Define roles" desc="Create roles to structure who does what in your club."
      footer={<FooterRow onBack={onBack} onSkip={onSkip} skipLabel="Skip" primary={
        <Button onClick={onDone} className="gap-2 bg-emerald-600 px-5 hover:bg-emerald-700">
          <Check size={14} /> Finish setup
        </Button>} />}>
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
  club: ClubData; sport: SportData | null;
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
        <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-base shadow-md">🎉</span>
      </div>
      <div>
        <h3 className="text-2xl font-bold tracking-tight text-gray-900">{club.name} is ready!</h3>
        <p className="mt-1 text-sm text-gray-500">Your club{sport ? ` · ${sport.name}` : ""} has been set up successfully.</p>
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
          Open {club.name} <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const CreateClubWizardPage = () => {
  usePageTitle("New Club");
  const [step, setStep]       = useState<WizardStep>(1);
  const [done, setDone]       = useState(false);
  const [club, setClub]       = useState<ClubData | null>(null);
  const [sport, setSport]     = useState<SportData | null>(null);
  const [invited, setInvited] = useState<InvitedPerson[]>([]);
  const [groups, setGroups]   = useState<CreatedGroup[]>([]);
  const [roles, setRoles]     = useState<CreatedRole[]>([]);
  const go = (s: WizardStep) => setStep(s);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      <WizardHeader steps={STEPS} current={step} done={done} />
      <div className="flex flex-1 overflow-hidden">
        <StepPanel steps={STEPS} current={step} done={done} club={club} sport={sport} />
        <main className="flex flex-1 flex-col overflow-hidden bg-white">
          {done && club ? (
            <DoneScreen club={club} sport={sport} invited={invited} groups={groups} roles={roles} />
          ) : step === 1 ? (
            <Step1 onDone={c => { setClub(c); go(2); }} />
          ) : step === 2 && club ? (
            <Step2 club={club} onDone={s => { setSport(s); go(3); }} onBack={() => go(1)} />
          ) : step === 3 && club ? (
            <Step3 club={club} invited={invited} setInvited={setInvited} onDone={() => go(4)} onBack={() => go(2)} onSkip={() => go(4)} />
          ) : step === 4 && club && sport ? (
            <Step4 sport={sport} groups={groups} setGroups={setGroups} onDone={() => go(5)} onBack={() => go(3)} onSkip={() => go(5)} />
          ) : step === 5 && club ? (
            <Step5 club={club} roles={roles} setRoles={setRoles} onDone={() => setDone(true)} onBack={() => go(4)} onSkip={() => setDone(true)} />
          ) : null}
        </main>
      </div>
    </div>
  );
};
