import { type ReactNode, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Globe,
  Hash,
  Mail,
  Phone,
  Plus,
  Text,
  Trash2,
  Type,
} from "lucide-react";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import type {
  ClubRegistrationFormUpsertRequest,
  RegistrationQuestionType,
  RegistrationUserFieldKey,
} from "@/services/api/swagger-contract";
import { clubLobbyService } from "@/services/club-lobby.service";

// ─── Types ────────────────────────────────────────────────────────────────────

type QuestionOptionState = { clientId: string; value: string; label: string; displayOrder: string };
type QuestionState = {
  clientId: string; title: string; description: string; isRequired: boolean;
  questionType: RegistrationQuestionType; displayOrder: string; options: QuestionOptionState[];
};
type SectionState = {
  clientId: string; title: string; description: string; displayOrder: string;
  userFields: RegistrationUserFieldKey[]; questions: QuestionState[];
};
type FormState = {
  title: string; category: string; description: string;
  imageUrl: string; displayOrder: string; isPublished: boolean; sections: SectionState[];
};

// ─── Constants ────────────────────────────────────────────────────────────────

const QUESTION_TYPES: RegistrationQuestionType[] = [
  "ShortAnswer", "LongAnswer", "Number", "Email", "PhoneNumber",
  "SingleChoice", "MultipleChoice", "Date", "Country",
];

const USER_FIELD_KEYS: RegistrationUserFieldKey[] = [
  "FirstName", "LastName", "Email", "DateOfBirth", "PrimaryPhone",
  "SecondaryPhone", "Gender", "Nationality", "Country", "City",
  "StateOrRegion", "StreetAddress", "ZipCode", "CompanyName", "EmergencyContactNumber",
];

const QUESTION_TYPE_LABELS: Record<RegistrationQuestionType, string> = {
  ShortAnswer: "Short answer", LongAnswer: "Long answer", Number: "Number",
  Email: "Email", PhoneNumber: "Phone", SingleChoice: "Single choice",
  MultipleChoice: "Multiple choice", Date: "Date", Country: "Country",
};

const FIELD_LABELS: Record<RegistrationUserFieldKey, string> = {
  FirstName: "First name", LastName: "Last name", Email: "Email",
  DateOfBirth: "Date of birth", PrimaryPhone: "Phone", SecondaryPhone: "Alt phone",
  Gender: "Gender", Nationality: "Nationality", Country: "Country", City: "City",
  StateOrRegion: "State / Region", StreetAddress: "Address", ZipCode: "ZIP code",
  CompanyName: "Company", EmergencyContactNumber: "Emergency",
};

const QUESTION_TYPE_ICONS: Record<RegistrationQuestionType, ReactNode> = {
  ShortAnswer: <Type size={12} />, LongAnswer: <Text size={12} />, Number: <Hash size={12} />,
  Email: <Mail size={12} />, PhoneNumber: <Phone size={12} />, SingleChoice: <CircleDot size={12} />,
  MultipleChoice: <CheckSquare size={12} />, Date: <Calendar size={12} />, Country: <Globe size={12} />,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const uid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}_${Math.random().toString(16).slice(2)}`;

const parseOrder = (s: string) => {
  const n = Number.parseInt(s.trim(), 10);
  return Number.isFinite(n) ? n : null;
};

const isChoiceType = (t: RegistrationQuestionType) =>
  t === "SingleChoice" || t === "MultipleChoice";

const emptyOption  = (): QuestionOptionState => ({ clientId: uid(), value: "", label: "", displayOrder: "" });
const emptyQuestion = (): QuestionState => ({
  clientId: uid(), title: "", description: "", isRequired: false,
  questionType: "ShortAnswer", displayOrder: "", options: [],
});
const emptySection = (): SectionState => ({
  clientId: uid(), title: "", description: "", displayOrder: "", userFields: [], questions: [],
});
const defaultForm = (): FormState => ({
  title: "", category: "", description: "", imageUrl: "", displayOrder: "", isPublished: false, sections: [],
});

// ─── Mappers ──────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const recordToState = (form: any): FormState => ({
  title:        form.title        ?? "",
  category:     form.category     ?? "",
  description:  form.description  ?? "",
  imageUrl:     form.imageUrl     ?? "",
  displayOrder: form.displayOrder?.toString() ?? "",
  isPublished:  form.isPublished  ?? false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sections: (form.sections ?? []).map((sec: any) => ({
    clientId:    sec.id ?? uid(),
    title:       sec.title        ?? "",
    description: sec.description  ?? "",
    displayOrder: sec.displayOrder?.toString() ?? "",
    userFields:  sec.userFields   ?? [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    questions: (sec.questions ?? []).map((q: any) => ({
      clientId:     q.id ?? uid(),
      title:        q.title        ?? "",
      description:  q.description  ?? "",
      isRequired:   q.isRequired   ?? false,
      questionType: q.questionType ?? "ShortAnswer",
      displayOrder: q.displayOrder?.toString() ?? "",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      options: (q.options ?? []).map((opt: any) => ({
        clientId: opt.id ?? uid(),
        value:        opt.value        ?? "",
        label:        opt.label        ?? "",
        displayOrder: opt.displayOrder?.toString() ?? "",
      })),
    })),
  })),
});

const stateToPayload = (state: FormState): ClubRegistrationFormUpsertRequest => ({
  title:        state.title.trim()       || null,
  category:     state.category.trim()    || null,
  description:  state.description.trim() || null,
  imageUrl:     state.imageUrl.trim()    || null,
  isPublished:  state.isPublished,
  displayOrder: parseOrder(state.displayOrder),
  sections: state.sections.map((sec) => ({
    title:        sec.title.trim()       || null,
    description:  sec.description.trim() || null,
    displayOrder: parseOrder(sec.displayOrder),
    userFields:   sec.userFields,
    questions: sec.questions.map((q) => ({
      title:        q.title.trim()       || null,
      description:  q.description.trim() || null,
      isRequired:   q.isRequired,
      questionType: q.questionType,
      displayOrder: parseOrder(q.displayOrder),
      options: isChoiceType(q.questionType)
        ? q.options.map((opt) => ({
            value:        opt.value.trim()        || null,
            label:        opt.label.trim()        || null,
            displayOrder: parseOrder(opt.displayOrder),
          }))
        : [],
    })),
  })),
});

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ClubLobbyFormPage = () => {
  const { formId }   = useParams<{ formId?: string }>();
  const isEditing    = Boolean(formId);
  usePageTitle(isEditing ? "Edit Form" : "New Form");

  const navigate       = useNavigate();
  const { pushToast }  = useToast();
  const queryClient    = useQueryClient();
  const selectedClubId = useSessionStore((s) => s.selectedClubId);

  const [form, setForm] = useState<FormState>(defaultForm);

  const formQuery = useQuery({
    queryKey: ["club-lobby", "form", selectedClubId, formId],
    queryFn:  () => clubLobbyService.getFormById(selectedClubId!, formId!),
    enabled:  Boolean(selectedClubId) && Boolean(formId),
  });

  useEffect(() => {
    if (formQuery.data?.data) setForm(recordToState(formQuery.data.data));
  }, [formQuery.data]);

  const createMut = useMutation({
    mutationFn: (p: ClubRegistrationFormUpsertRequest) => clubLobbyService.createForm(selectedClubId!, p),
    onSuccess: () => {
      pushToast("Form created.", "success");
      void queryClient.invalidateQueries({ queryKey: ["club-lobby"] });
      navigate("/clubs/lobby");
    },
    onError: (e: Error) => pushToast(e.message, "error"),
  });

  const updateMut = useMutation({
    mutationFn: (p: ClubRegistrationFormUpsertRequest) =>
      clubLobbyService.updateForm(selectedClubId!, formId!, p),
    onSuccess: () => {
      pushToast("Changes saved.", "success");
      void queryClient.invalidateQueries({ queryKey: ["club-lobby"] });
      navigate("/clubs/lobby");
    },
    onError: (e: Error) => pushToast(e.message, "error"),
  });

  const isBusy = createMut.isPending || updateMut.isPending;

  const handleSave = () => {
    if (!form.title.trim()) { pushToast("Form title is required.", "error"); return; }
    const payload = stateToPayload(form);
    if (isEditing) updateMut.mutate(payload);
    else           createMut.mutate(payload);
  };

  const patchForm = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const updateSection = (clientId: string, updater: (s: SectionState) => SectionState) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s) => s.clientId === clientId ? updater(s) : s) }));

  if (!selectedClubId)
    return <EmptyState title="No club selected" description="Select a club from the sidebar first." />;
  if (formQuery.isLoading) return <PageLoader label="Loading form…" />;
  if (formQuery.isError)
    return <EmptyState title="Could not load form" description="Check your permissions and try again." />;

  return (
    <div className="flex flex-col" style={{ minHeight: "100%" }}>
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-gray-100 bg-white px-6">
        <Link
          to="/clubs/lobby"
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <ArrowLeft size={14} />
          Lobby
        </Link>

        <div className="h-4 w-px bg-gray-200" />

        <p className="truncate text-sm font-medium text-gray-900">
          {isEditing
            ? (form.title.trim() ? `Editing "${form.title}"` : "Edit form")
            : "New registration form"}
        </p>

        <div className="ml-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => patchForm("isPublished", !form.isPublished)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-all",
              form.isPublished
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-700",
            )}
          >
            <span
              className={cn(
                "relative flex h-4 w-7 shrink-0 items-center rounded-full transition-colors",
                form.isPublished ? "bg-emerald-500" : "bg-gray-300",
              )}
            >
              <span
                className={cn(
                  "absolute left-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform",
                  form.isPublished ? "translate-x-3" : "translate-x-0",
                )}
              />
            </span>
            {form.isPublished ? "Published" : "Draft"}
          </button>

          <Button onClick={handleSave} isLoading={isBusy} className="gap-1.5 px-5">
            <Check size={14} />
            {isEditing ? "Save changes" : "Create form"}
          </Button>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Settings sidebar ── */}
        <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-r border-gray-100 bg-white lg:flex">
          <div className="p-6 space-y-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
              Form settings
            </p>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-gray-700">
                  Title <span className="text-red-400">*</span>
                </label>
                <Input
                  value={form.title}
                  placeholder="e.g. Summer Camp Sign-up"
                  onChange={(e) => patchForm("title", e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-gray-700">Category</label>
                <Input
                  value={form.category}
                  placeholder="e.g. Youth Programs"
                  onChange={(e) => patchForm("category", e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-gray-700">Description</label>
                <Textarea
                  rows={3}
                  value={form.description}
                  placeholder="What is this form for?"
                  onChange={(e) => patchForm("description", e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-gray-700">Image URL</label>
                <Input
                  value={form.imageUrl}
                  placeholder="https://…"
                  onChange={(e) => patchForm("imageUrl", e.target.value)}
                />
                {form.imageUrl.trim() && (
                  <div className="mt-2 overflow-hidden rounded-lg border border-gray-100">
                    <img
                      src={form.imageUrl}
                      alt="Preview"
                      className="h-24 w-full object-cover"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-gray-700">Display order</label>
                <Input
                  type="number"
                  value={form.displayOrder}
                  placeholder="e.g. 1"
                  onChange={(e) => patchForm("displayOrder", e.target.value)}
                />
              </div>
            </div>
          </div>
        </aside>

        {/* ── Sections builder ── */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-6 lg:p-8">
          {/* Mobile-only settings callout */}
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 lg:hidden">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-400">Form settings</p>
            <div className="space-y-3">
              <Input
                value={form.title}
                placeholder="Form title *"
                onChange={(e) => patchForm("title", e.target.value)}
              />
              <Input
                value={form.category}
                placeholder="Category (optional)"
                onChange={(e) => patchForm("category", e.target.value)}
              />
              <Textarea
                rows={2}
                value={form.description}
                placeholder="Description (optional)"
                onChange={(e) => patchForm("description", e.target.value)}
              />
            </div>
          </div>

          <div className="mx-auto max-w-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-gray-700">
                Sections
                <span className="ml-1.5 text-gray-400">({form.sections.length})</span>
              </h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setForm((f) => ({ ...f, sections: [...f.sections, emptySection()] }))}
              >
                <Plus size={13} /> Add section
              </Button>
            </div>

            {form.sections.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 py-20 text-center">
                <p className="text-sm text-gray-400">
                  No sections yet — sections group your questions.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setForm((f) => ({ ...f, sections: [emptySection()] }))}
                >
                  <Plus size={13} /> Add first section
                </Button>
              </div>
            ) : (
              form.sections.map((section, si) => (
                <SectionEditor
                  key={section.clientId}
                  section={section}
                  index={si}
                  onUpdate={(updater) => updateSection(section.clientId, updater)}
                  onRemove={() =>
                    setForm((f) => ({
                      ...f,
                      sections: f.sections.filter((s) => s.clientId !== section.clientId),
                    }))
                  }
                />
              ))
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

// ─── Section editor ───────────────────────────────────────────────────────────

const SectionEditor = ({
  section, index, onUpdate, onRemove,
}: {
  section: SectionState;
  index: number;
  onUpdate: (updater: (s: SectionState) => SectionState) => void;
  onRemove: () => void;
}) => {
  const [open, setOpen] = useState(true);
  const questionCount   = section.questions.length;
  const fieldCount      = section.userFields.length;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      {/* ── Section header ── */}
      <div className="flex items-center gap-3 px-5 py-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-3 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-900 text-[11px] font-bold text-white">
            {index + 1}
          </span>
          <span className="font-semibold text-gray-900">
            {section.title.trim() || `Section ${index + 1}`}
          </span>
          <span className="ml-auto flex items-center gap-2 text-[12px] text-gray-400">
            {fieldCount > 0 && <span>{fieldCount} field{fieldCount !== 1 ? "s" : ""}</span>}
            {questionCount > 0 && <span>{questionCount} question{questionCount !== 1 ? "s" : ""}</span>}
            {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="ml-1 shrink-0 rounded-lg p-1.5 text-gray-300 transition hover:bg-red-50 hover:text-red-500"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {open && (
        <div className="border-t border-gray-100 space-y-5 px-5 pb-6 pt-5">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-gray-500">Title</label>
              <Input
                value={section.title}
                placeholder="e.g. Personal Info"
                onChange={(e) => onUpdate((s) => ({ ...s, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-gray-500">Display order</label>
              <Input
                type="number"
                value={section.displayOrder}
                placeholder="1"
                onChange={(e) => onUpdate((s) => ({ ...s, displayOrder: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-gray-500">Description</label>
            <Textarea
              rows={2}
              value={section.description}
              placeholder="Optional instructions for this section…"
              onChange={(e) => onUpdate((s) => ({ ...s, description: e.target.value }))}
            />
          </div>

          {/* User profile fields */}
          <div>
            <p className="mb-2.5 text-[12px] font-semibold text-gray-500">User profile fields</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {USER_FIELD_KEYS.map((key) => {
                const checked = section.userFields.includes(key);
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex cursor-pointer select-none items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12px] transition-all",
                      checked
                        ? "border-gray-900 bg-gray-900 text-white"
                        : "border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={(e) =>
                        onUpdate((s) => ({
                          ...s,
                          userFields: e.target.checked
                            ? [...s.userFields, key]
                            : s.userFields.filter((k) => k !== key),
                        }))
                      }
                    />
                    {checked && <Check size={10} strokeWidth={3} className="shrink-0" />}
                    {FIELD_LABELS[key]}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Questions */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-gray-500">
                Questions ({section.questions.length})
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onUpdate((s) => ({ ...s, questions: [...s.questions, emptyQuestion()] }))}
              >
                <Plus size={12} /> Add question
              </Button>
            </div>

            {section.questions.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 py-5 text-center text-[13px] text-gray-400">
                No questions in this section yet.
              </p>
            ) : (
              section.questions.map((question, qi) => (
                <QuestionEditor
                  key={question.clientId}
                  question={question}
                  index={qi}
                  onUpdate={(updater) =>
                    onUpdate((s) => ({
                      ...s,
                      questions: s.questions.map((q) =>
                        q.clientId === question.clientId ? updater(q) : q,
                      ),
                    }))
                  }
                  onRemove={() =>
                    onUpdate((s) => ({
                      ...s,
                      questions: s.questions.filter((q) => q.clientId !== question.clientId),
                    }))
                  }
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Question editor ──────────────────────────────────────────────────────────

const QuestionEditor = ({
  question, index, onUpdate, onRemove,
}: {
  question: QuestionState;
  index: number;
  onUpdate: (updater: (q: QuestionState) => QuestionState) => void;
  onRemove: () => void;
}) => (
  <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
    {/* Question header */}
    <div className="flex items-center gap-2">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600">
        {index + 1}
      </span>
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-gray-500">
        {QUESTION_TYPE_ICONS[question.questionType]}
        {QUESTION_TYPE_LABELS[question.questionType]}
      </span>
      {question.isRequired && (
        <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-500">
          Required
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="ml-auto rounded-lg p-1.5 text-gray-300 transition hover:bg-red-50 hover:text-red-500"
      >
        <Trash2 size={13} />
      </button>
    </div>

    {/* Fields */}
    <div className="grid grid-cols-2 gap-2.5">
      <div>
        <label className="mb-1 block text-[11px] font-medium text-gray-500">Question text</label>
        <Input
          value={question.title}
          placeholder="e.g. What is your full name?"
          onChange={(e) => onUpdate((q) => ({ ...q, title: e.target.value }))}
        />
      </div>
      <div>
        <label className="mb-1 block text-[11px] font-medium text-gray-500">Display order</label>
        <Input
          type="number"
          value={question.displayOrder}
          placeholder="1"
          onChange={(e) => onUpdate((q) => ({ ...q, displayOrder: e.target.value }))}
        />
      </div>
    </div>

    <div>
      <label className="mb-1 block text-[11px] font-medium text-gray-500">Help text (optional)</label>
      <Input
        value={question.description}
        placeholder="Additional instructions for the respondent…"
        onChange={(e) => onUpdate((q) => ({ ...q, description: e.target.value }))}
      />
    </div>

    <div className="flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-[140px]">
        <label className="mb-1 block text-[11px] font-medium text-gray-500">Answer type</label>
        <select
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px] text-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-200"
          value={question.questionType}
          onChange={(e) =>
            onUpdate((q) => {
              const next = e.target.value as RegistrationQuestionType;
              return { ...q, questionType: next, options: isChoiceType(next) ? q.options : [] };
            })
          }
        >
          {QUESTION_TYPES.map((t) => (
            <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>
          ))}
        </select>
      </div>
      <label className="flex cursor-pointer select-none items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] text-gray-600 transition hover:border-gray-300">
        <input
          type="checkbox"
          className="h-3.5 w-3.5 accent-gray-900"
          checked={question.isRequired}
          onChange={(e) => onUpdate((q) => ({ ...q, isRequired: e.target.checked }))}
        />
        Required
      </label>
    </div>

    {/* Choice options */}
    {isChoiceType(question.questionType) && (
      <div className="space-y-2 rounded-lg border border-dashed border-gray-200 bg-white p-3">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Answer options</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onUpdate((q) => ({ ...q, options: [...q.options, emptyOption()] }))}
          >
            <Plus size={11} /> Add
          </Button>
        </div>

        {question.options.length === 0 ? (
          <p className="text-[12px] text-gray-400 py-1">No options yet — add some above.</p>
        ) : (
          <div className="space-y-1.5">
            {question.options.map((opt) => (
              <div key={opt.clientId} className="flex items-center gap-2">
                <Input
                  placeholder="Value"
                  value={opt.value}
                  className="flex-1"
                  onChange={(e) =>
                    onUpdate((q) => ({
                      ...q,
                      options: q.options.map((o) =>
                        o.clientId === opt.clientId ? { ...o, value: e.target.value } : o,
                      ),
                    }))
                  }
                />
                <Input
                  placeholder="Label"
                  value={opt.label}
                  className="flex-[2]"
                  onChange={(e) =>
                    onUpdate((q) => ({
                      ...q,
                      options: q.options.map((o) =>
                        o.clientId === opt.clientId ? { ...o, label: e.target.value } : o,
                      ),
                    }))
                  }
                />
                <Input
                  type="number"
                  placeholder="#"
                  value={opt.displayOrder}
                  className="w-14 shrink-0"
                  onChange={(e) =>
                    onUpdate((q) => ({
                      ...q,
                      options: q.options.map((o) =>
                        o.clientId === opt.clientId ? { ...o, displayOrder: e.target.value } : o,
                      ),
                    }))
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdate((q) => ({
                      ...q,
                      options: q.options.filter((o) => o.clientId !== opt.clientId),
                    }))
                  }
                  className="shrink-0 rounded-lg p-1.5 text-gray-300 transition hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )}
  </div>
);
