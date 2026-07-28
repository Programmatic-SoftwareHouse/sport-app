/**
 * Edit-club wizard — mirrors the create flow but pre-fills existing data.
 * After each step is saved the user is asked: "Exit wizard" or "Continue".
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { env } from "@/lib/env";
import { z } from "zod";
import {
  Check, ChevronRight, Copy, Layers, Loader2, Mail,
  Pencil, Plus, Share2, Shield, Trophy, Users, ArrowLeft,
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
import type { UpdateClubRequest } from "@/services/api/swagger-contract";
import {
  type ClubData, type SportData, type InvitedPerson, type CreatedGroup, type CreatedRole,
  type WizardStepDef,
  SPORT_TYPES,
  CurrencyCombobox, CountryCombobox, FormatPicker, ColorSwatch, FieldErr,
  WizardHeader, StepPanel, StepShell, FooterRow, SavedChoiceRow,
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

// ─── Schemas ──────────────────────────────────────────────────────────────────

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

// ─── Step 1 — Edit club details ───────────────────────────────────────────────

const EditClubStep = ({
  clubId,
  initialName, initialDescription, initialCountry,
  initialCurrencyCode, initialDomainName, initialSubdomainName,
  initialMainColor, initialSecondColor,
  initialImageMaxCount, initialImageFormats, initialImageMaxSizeMb,
  currentIsActive, onClose, onContinue,
}: {
  clubId: string;
  initialName: string;
  initialDescription: string;
  initialCountry: string;
  initialCurrencyCode: string;
  initialDomainName: string;
  initialSubdomainName: string;
  initialMainColor: string;
  initialSecondColor: string;
  initialImageMaxCount: number;
  initialImageFormats: string;
  initialImageMaxSizeMb: number;
  currentIsActive: boolean;
  onClose: () => void;
  onContinue: (club: ClubData) => void;
}) => {
  const { pushToast } = useToast();
  const [saved, setSaved] = useState<ClubData | null>(null);

  const form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      name: initialName,
      description: initialDescription,
      country: initialCountry,
      currencyCode: initialCurrencyCode,
      resourceImageMaxCount: initialImageMaxCount,
      resourceImageAllowedFormats: initialImageFormats,
      resourceImageMaxSizeMb: initialImageMaxSizeMb,
      mainColor: initialMainColor,
      secondColor: initialSecondColor,
      domainName: initialDomainName,
      subdomainName: initialSubdomainName,
    },
  });
  const e = form.formState.errors;

  const mut = useMutation({
    mutationFn: async (v: Step1Form) => {
      await clubsService.updateClub(clubId, {
        name: v.name.trim(), description: v.description.trim(),
        isActive: currentIsActive,
        currencyCode: v.currencyCode.trim(),
        resourceImageMaxCount: v.resourceImageMaxCount,
        resourceImageAllowedFormats: v.resourceImageAllowedFormats.trim(),
        resourceImageMaxSizeMb: v.resourceImageMaxSizeMb,
        mainColor: v.mainColor.trim(), secondColor: v.secondColor.trim(),
        domainName: v.domainName.trim(), subdomainName: v.subdomainName.trim(),
        country: v.country.trim() || null,
      } satisfies UpdateClubRequest);
      const details = await clubsService.getClubById(clubId);
      return { id: clubId, name: v.name.trim(), inviteCode: details.data?.inviteCode ?? "" };
    },
    onSuccess: club => { setSaved(club); pushToast("Club updated", "success"); },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  if (saved) {
    return (
      <StepShell stepNum={1} total={5} title="Club details" desc="Your changes have been saved."
        footer={
          <SavedChoiceRow
            label="Club updated successfully"
            closeLabel="Exit wizard"
            continueLabel="Continue to sport"
            onClose={onClose}
            onContinue={() => onContinue(saved)}
          />
        }>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Check size={26} strokeWidth={2.5} />
          </span>
          <p className="text-lg font-bold text-gray-900">{saved.name}</p>
          <p className="text-sm text-gray-400">All changes saved. What would you like to do next?</p>
        </div>
      </StepShell>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(v => mut.mutate(v))} className="flex flex-1 flex-col overflow-hidden">
      <StepShell stepNum={1} total={5} title="Edit club details" desc="Update your club's name, branding, and configuration."
        footer={
          <FooterRow primary={
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={onClose} className="px-4">
                Cancel
              </Button>
              <Button type="submit" isLoading={mut.isPending} className="gap-2 px-5">
                Save changes <Check size={14} />
              </Button>
            </div>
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

// ─── Step 2 — Manage sports ───────────────────────────────────────────────────

type ExistingSport = {
  id: string; name: string; type: string | null;
  description: string | null; isActive: boolean;
};

const editSportSchema = z.object({
  name: z.string().min(2, "Required").max(100),
  type: z.string().min(1, "Select a type"),
  description: z.string().max(300).optional(),
  isActive: z.boolean(),
});
type EditSportForm = z.infer<typeof editSportSchema>;

const addSportSchema = z.object({
  name: z.string().min(2, "Sport name is required").max(100),
  type: z.string().min(1, "Select a sport type"),
  description: z.string().max(300).optional(),
});
type AddSportForm = z.infer<typeof addSportSchema>;

// ── Inline sport editor ───────────────────────────────────────────────────────
const SportInlineEdit = ({
  sport, clubId, onClose,
}: { sport: ExistingSport; clubId: string; onClose: () => void }) => {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const form = useForm<EditSportForm>({
    resolver: zodResolver(editSportSchema),
    defaultValues: {
      name: sport.name, type: sport.type ?? "",
      description: sport.description ?? "", isActive: sport.isActive,
    },
  });
  const selectedType = form.watch("type");
  const isActiveVal  = form.watch("isActive");
  const e            = form.formState.errors;

  const mut = useMutation({
    mutationFn: (v: EditSportForm) =>
      sportsService.updateSport(sport.id, {
        name: v.name.trim(), description: v.description?.trim() || v.name.trim(),
        type: v.type, isActive: v.isActive,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["sports", clubId] });
      pushToast("Sport updated", "success");
      onClose();
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  return (
    <form onSubmit={form.handleSubmit(v => mut.mutate(v))} className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
      {/* Type picker (compact) */}
      <div>
        <label className="mb-2 block text-[12px] font-semibold text-gray-500 uppercase tracking-wide">Sport type</label>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {SPORT_TYPES.map(({ type, Icon, enabled }) => {
            const isSel = selectedType === type;
            return (
              <button key={type} type="button" disabled={!enabled}
                onClick={() => form.setValue("type", type, { shouldValidate: true })}
                className={cn(
                  "relative flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center transition-all",
                  isSel ? "border-gray-900 bg-gray-900"
                    : enabled ? "border-gray-200 bg-white hover:border-gray-400"
                    : "cursor-not-allowed border-gray-100 bg-white opacity-40",
                )}>
                <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg",
                  isSel ? "bg-white/15 text-white" : "bg-gray-100 text-gray-600")}>
                  <Icon size={16} />
                </span>
                <span className={cn("text-[10px] font-semibold leading-tight",
                  isSel ? "text-white" : "text-gray-600")}>{type}</span>
              </button>
            );
          })}
        </div>
        <FieldErr msg={e.type?.message} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-gray-600">Name</label>
          <Input {...form.register("name")} className="h-9 text-sm" />
          <FieldErr msg={e.name?.message} />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-gray-600">
            Description <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <Input {...form.register("description")} placeholder="Brief description" className="h-9 text-sm" />
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <button type="button"
          onClick={() => form.setValue("isActive", !isActiveVal)}
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors",
            isActiveVal
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-gray-200 bg-white text-gray-500",
          )}>
          <span className={cn("h-2 w-2 rounded-full", isActiveVal ? "bg-emerald-500" : "bg-gray-300")} />
          {isActiveVal ? "Active" : "Inactive"}
        </button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose} className="h-8 px-3 text-sm">Cancel</Button>
          <Button type="submit" isLoading={mut.isPending} className="h-8 gap-1.5 px-3 text-sm">
            <Check size={13} /> Save
          </Button>
        </div>
      </div>
    </form>
  );
};

// ── Sport read-mode row ───────────────────────────────────────────────────────
const SportRowItem = ({ sport, onEdit }: { sport: ExistingSport; onEdit: () => void }) => {
  const SportIcon = SPORT_TYPES.find(s => s.type === sport.type)?.Icon
    ?? SPORT_TYPES[SPORT_TYPES.length - 1].Icon;
  return (
    <div className="flex items-center gap-3 bg-white px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
        <SportIcon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-gray-900">{sport.name}</p>
        <p className="text-[12px] text-gray-400">{sport.type ?? "Unknown type"}</p>
      </div>
      <span className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
        sport.isActive ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400",
      )}>
        {sport.isActive ? "Active" : "Inactive"}
      </span>
      <button onClick={onEdit}
        className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800">
        <Pencil size={11} /> Edit
      </button>
    </div>
  );
};

// ── Main step ─────────────────────────────────────────────────────────────────
const AddSportStep = ({
  club, onClose, onContinue, onBack,
}: {
  club: ClubData;
  onClose: () => void;
  onContinue: (sport: SportData) => void;
  onBack: () => void;
}) => {
  const { pushToast }           = useToast();
  const queryClient             = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [lastAdded, setLastAdded] = useState<SportData | null>(null);

  const sportsQuery = useQuery({
    queryKey: ["sports", club.id],
    queryFn:  () => sportsService.getSportsByClub(club.id),
  });

  const sports: ExistingSport[] = (sportsQuery.data?.data ?? []).map(s => ({
    id: s.id, name: s.name, type: s.type,
    description: s.description, isActive: s.isActive,
  }));

  const form = useForm<AddSportForm>({
    resolver: zodResolver(addSportSchema),
    defaultValues: { name: "", type: "", description: "" },
  });
  const selectedType = form.watch("type");
  const e            = form.formState.errors;

  const addMut = useMutation({
    mutationFn: (v: AddSportForm) =>
      sportsService.createSport({
        name: v.name.trim(), description: v.description?.trim() || v.name.trim(),
        type: v.type, clubId: club.id,
      }),
    onSuccess: (res, v) => {
      const id = res.data?.id;
      if (!id) throw new Error("Sport ID missing.");
      const s: SportData = { id, name: v.name.trim(), type: v.type };
      setLastAdded(s);
      void queryClient.invalidateQueries({ queryKey: ["sports", club.id] });
      form.reset();
      pushToast(`${v.name.trim()} added`, "success");
    },
    onError: (err: Error) => pushToast(err.message, "error"),
  });

  const handleContinue = () => {
    const pick = lastAdded
      ?? (sports.length > 0 ? { id: sports[0].id, name: sports[0].name, type: sports[0].type ?? "Soccer" } : null);
    if (!pick) {
      pushToast("Add at least one sport to continue", "error");
      return;
    }
    onContinue(pick);
  };

  return (
    <StepShell stepNum={2} total={5}
      title="Manage sports"
      desc="Edit existing sports or add a new one to the club."
      footer={
        <FooterRow onBack={onBack}
          primary={
            <Button onClick={handleContinue} className="gap-2 px-5">
              Continue <ChevronRight size={14} />
            </Button>
          }
        />
      }>
      <div className="space-y-8">

        {/* ── Existing sports ─────────────────────────────────────────────── */}
        {sportsQuery.isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 size={22} className="animate-spin text-gray-300" />
          </div>
        ) : sports.length > 0 ? (
          <div>
            <p className="mb-2.5 text-[13px] font-semibold text-gray-700">
              Current sports · {sports.length}
            </p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {sports.map(sport =>
                editingId === sport.id ? (
                  <div key={sport.id} className="p-3">
                    <SportInlineEdit sport={sport} clubId={club.id} onClose={() => setEditingId(null)} />
                  </div>
                ) : (
                  <SportRowItem key={sport.id} sport={sport} onEdit={() => setEditingId(sport.id)} />
                ),
              )}
            </div>
          </div>
        ) : null}

        {/* ── Add new sport ────────────────────────────────────────────────── */}
        <div>
          <p className="mb-3 text-[13px] font-semibold text-gray-700">Add a sport</p>
          <form onSubmit={form.handleSubmit(v => addMut.mutate(v))} className="space-y-4">
            <div>
              <label className="mb-2.5 block text-[12px] font-medium text-gray-500">Sport type</label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {SPORT_TYPES.map(({ type, Icon, enabled }) => {
                  const isSel = selectedType === type;
                  return (
                    <button key={type} type="button" disabled={!enabled}
                      onClick={() => form.setValue("type", type, { shouldValidate: true })}
                      className={cn(
                        "relative flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-all",
                        isSel ? "border-gray-900 bg-gray-900"
                          : enabled ? "border-gray-200 bg-white hover:border-gray-400"
                          : "cursor-not-allowed border-gray-100 bg-gray-50/60",
                      )}>
                      {!enabled && (
                        <span className="absolute right-1 top-1 rounded-full bg-gray-100 px-1 py-px text-[8px] font-bold uppercase tracking-wider text-gray-400">Soon</span>
                      )}
                      <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg",
                        isSel ? "bg-white/15 text-white" : enabled ? "bg-gray-100 text-gray-600" : "bg-gray-100 text-gray-300")}>
                        <Icon size={18} />
                      </span>
                      <span className={cn("text-[11px] font-semibold leading-tight",
                        isSel ? "text-white" : enabled ? "text-gray-700" : "text-gray-400")}>{type}</span>
                    </button>
                  );
                })}
              </div>
              <FieldErr msg={e.type?.message} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">Sport name</label>
                <Input {...form.register("name")}
                  placeholder={selectedType && selectedType !== "Other" ? `e.g. ${selectedType} — First Team` : "e.g. Main Squad"}
                  className="h-10" />
                <FieldErr msg={e.name?.message} />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-gray-700">
                  Description <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <Input {...form.register("description")} placeholder="Brief description" className="h-10" />
              </div>
            </div>
            <Button type="submit" isLoading={addMut.isPending} disabled={addMut.isPending} className="gap-2">
              <Plus size={14} /> Add sport
            </Button>
          </form>
        </div>

      </div>
    </StepShell>
  );
};

// ─── Step 3 — Invite members ──────────────────────────────────────────────────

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
  const handleDone = () => setSaved(true);

  if (saved) {
    return (
      <StepShell stepNum={3} total={5} title="Invite members" desc="Invitations sent."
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
    <StepShell stepNum={3} total={5} title="Invite members" desc="Share the club invite code or send email invitations directly."
      footer={
        <FooterRow onBack={onBack} onSkip={onSkip}
          primary={
            <Button onClick={handleDone} className="gap-2 px-5">
              Done inviting <ChevronRight size={14} />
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

// ─── Step 4 — Groups ──────────────────────────────────────────────────────────

const GroupsStep = ({ sport, groups, setGroups, onClose, onContinue, onBack, onSkip }: {
  sport: SportData; groups: CreatedGroup[];
  setGroups: React.Dispatch<React.SetStateAction<CreatedGroup[]>>;
  onClose: () => void; onContinue: () => void; onBack: () => void; onSkip: () => void;
}) => {
  const { pushToast } = useToast();
  const [name, setName]                   = useState("");
  const [parentGroupId, setParentGroupId] = useState("");
  const [nameErr, setNameErr]             = useState("");
  const [busy, setBusy]                   = useState(false);
  const [saved, setSaved]                 = useState(false);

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

  if (saved) {
    return (
      <StepShell stepNum={4} total={5} title="Create groups" desc="Groups created."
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
    <StepShell stepNum={4} total={5} title="Create groups" desc={`Organise members under ${sport.name} into squads, teams, or departments.`}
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
      <StepShell stepNum={5} total={5} title="Define roles" desc="Roles created."
        footer={
          <SavedChoiceRow
            label={`${roles.length} role(s) created`}
            closeLabel="Exit wizard"
            continueLabel="Finish & view club"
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
    <StepShell stepNum={5} total={5} title="Define roles" desc="Create roles to structure who does what in your club."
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
        <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-base shadow-md">✓</span>
      </div>
      <div>
        <h3 className="text-2xl font-bold tracking-tight text-gray-900">{club.name} updated!</h3>
        <p className="mt-1 text-sm text-gray-500">Your changes have been saved successfully.</p>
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

export const EditClubWizardPage = () => {
  const { clubId } = useParams<{ clubId: string }>();
  const navigate   = useNavigate();

  // In fixed-tenant mode, only allow editing the locked club.
  if (env.clubId && clubId !== env.clubId) return <Navigate to="/settings" replace />;

  const { data: clubDetails, isLoading } = useQuery({
    queryKey: ["club", clubId],
    queryFn: () => clubsService.getClubById(clubId!),
    enabled: Boolean(clubId),
  });

  const cd            = clubDetails?.data;
  const clubName      = cd?.name ?? "";
  const clubDesc      = cd?.description ?? "";
  const inviteCode    = cd?.inviteCode ?? "";
  const clubIsActive  = cd?.isActive ?? true;
  const clubCountry   = cd?.country ?? "";
  const clubCurrency  = cd?.currencyCode ?? "";
  const clubDomain    = cd?.domainName ?? "";
  const clubSubdomain = cd?.subdomainName ?? "";
  const clubMainColor = cd?.mainColor ?? "#00338d";
  const clubSecColor  = cd?.secondColor ?? "#da1a2e";
  const clubImgCount  = cd?.resourceImageMaxCount ?? 100;
  const clubImgFmts   = cd?.resourceImageAllowedFormats ?? "jpg,png,webp";
  const clubImgSize   = cd?.resourceImageMaxSizeMb ?? 10;

  usePageTitle(clubName ? `Edit ${clubName}` : "Edit Club");

  const [step, setStep]       = useState<WizardStep>(1);
  const [done, setDone]       = useState(false);
  const [club, setClub]       = useState<ClubData | null>(null);
  const [sport, setSport]     = useState<SportData | null>(null);
  const [invited, setInvited] = useState<InvitedPerson[]>([]);
  const [groups, setGroups]   = useState<CreatedGroup[]>([]);
  const [roles, setRoles]     = useState<CreatedRole[]>([]);
  const go = (s: WizardStep) => setStep(s);
  const close = () => navigate("/clubs");

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-gray-400" />
      </div>
    );
  }

  const resolvedClub = club ?? (clubId ? { id: clubId, name: clubName, inviteCode } : null);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      <WizardHeader steps={STEPS} current={step} done={done} />
      <div className="flex flex-1 overflow-hidden">
        <StepPanel steps={STEPS} current={step} done={done} club={resolvedClub} sport={sport} />
        <main className="flex flex-1 flex-col overflow-hidden bg-white">
          {done && resolvedClub ? (
            <DoneScreen club={resolvedClub} sport={sport} invited={invited} groups={groups} roles={roles} />
          ) : step === 1 && clubId ? (
            <EditClubStep
              clubId={clubId}
              initialName={clubName}
              initialDescription={clubDesc}
              initialCountry={clubCountry}
              initialCurrencyCode={clubCurrency}
              initialDomainName={clubDomain}
              initialSubdomainName={clubSubdomain}
              initialMainColor={clubMainColor}
              initialSecondColor={clubSecColor}
              initialImageMaxCount={clubImgCount}
              initialImageFormats={clubImgFmts}
              initialImageMaxSizeMb={clubImgSize}
              currentIsActive={clubIsActive}
              onClose={close}
              onContinue={c => { setClub(c); go(2); }}
            />
          ) : step === 2 && resolvedClub ? (
            <AddSportStep
              club={resolvedClub}
              onClose={close}
              onContinue={s => { setSport(s); go(3); }}
              onBack={() => go(1)}
            />
          ) : step === 3 && resolvedClub ? (
            <InviteStep
              club={resolvedClub} invited={invited} setInvited={setInvited}
              onClose={close} onContinue={() => go(4)} onBack={() => go(2)} onSkip={() => go(4)}
            />
          ) : step === 4 && resolvedClub && sport ? (
            <GroupsStep
              sport={sport} groups={groups} setGroups={setGroups}
              onClose={close} onContinue={() => go(5)} onBack={() => go(3)} onSkip={() => go(5)}
            />
          ) : step === 5 && resolvedClub ? (
            <RolesStep
              club={resolvedClub} roles={roles} setRoles={setRoles}
              onClose={close} onDone={() => setDone(true)} onBack={() => go(4)}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
};
