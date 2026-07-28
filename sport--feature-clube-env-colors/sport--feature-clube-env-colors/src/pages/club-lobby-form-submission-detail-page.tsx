import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Hash,
  Mail,
  MessageSquare,
  StickyNote,
  User,
} from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import type { Submission, SubmissionAnswer } from "./club-lobby-form-submissions-page";
import { FIELD_LABELS, fieldLabel, formatDate } from "./club-lobby-form-submissions-page";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const answerDisplay = (ans: SubmissionAnswer) =>
  ans.values ? ans.values.join(", ") : (ans.value ?? "—");

const TYPE_COLORS: Record<string, string> = {
  ShortAnswer:  "bg-sky-50 text-sky-700 border-sky-200",
  LongAnswer:   "bg-violet-50 text-violet-700 border-violet-200",
  MultiChoice:  "bg-emerald-50 text-emerald-700 border-emerald-200",
  Checkbox:     "bg-teal-50 text-teal-700 border-teal-200",
  Dropdown:     "bg-indigo-50 text-indigo-700 border-indigo-200",
  Date:         "bg-rose-50 text-rose-700 border-rose-200",
  Number:       "bg-amber-50 text-amber-700 border-amber-200",
};

const typeColor = (t?: string) =>
  t ? (TYPE_COLORS[t] ?? "bg-gray-100 text-gray-600 border-gray-200") : "";

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ClubLobbyFormSubmissionDetailPage = () => {
  usePageTitle("Submission detail");
  const navigate   = useNavigate();
  const { formId } = useParams<{ formId: string; submissionId: string }>();
  const { state }  = useLocation();
  const sub        = state as Submission | null;

  if (!sub) {
    return (
      <EmptyState
        title="Submission not found"
        description="Please go back and open the submission from the list."
      />
    );
  }

  const fieldEntries = Object.entries(sub.fields);
  const displayName  = sub.userName ?? sub.userEmail ?? "Anonymous";
  const submittedAt  = formatDate(sub.submittedAtUtc);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* ── Back ── */}
      <button
        onClick={() => navigate(`/clubs/lobby/forms/${formId}/submissions`)}
        className="flex items-center gap-1.5 text-[13px] text-gray-400 transition hover:text-gray-700"
      >
        <ArrowLeft size={14} />
        Back to submissions
      </button>

      {/* ── Identity card ── */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Colored top strip */}
        <div className="h-1.5 w-full bg-linear-to-r from-indigo-500 to-violet-500" />

        <div className="px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{displayName}</h1>
              {sub.userEmail && sub.userName && (
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-gray-500">
                  <Mail size={12} />
                  {sub.userEmail}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-1 text-[12px] text-gray-400">
              {submittedAt && (
                <span className="flex items-center gap-1.5">
                  <CalendarClock size={12} />
                  {submittedAt}
                </span>
              )}
              <span className="flex items-center gap-1.5 font-mono text-[11px]">
                <Hash size={11} />
                {sub.submissionId}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Profile fields ── */}
      {fieldEntries.length > 0 && (
        <section>
          <SectionHeading icon={<User size={13} />} title="Profile fields" count={fieldEntries.length} />
          <div className="grid gap-3 sm:grid-cols-2">
            {fieldEntries.map(([key, value]) => (
              <FieldCell key={key} label={fieldLabel(key)} value={value} />
            ))}
          </div>
        </section>
      )}

      {/* ── Answers ── */}
      {sub.answers.length > 0 && (
        <section>
          <SectionHeading icon={<MessageSquare size={13} />} title="Answers" count={sub.answers.length} />
          <div className="space-y-3">
            {sub.answers.map((ans, i) => (
              <AnswerCard key={ans.questionId} ans={ans} index={i + 1} />
            ))}
          </div>
        </section>
      )}

      {/* ── Notes ── */}
      {sub.notes && (
        <section>
          <SectionHeading icon={<StickyNote size={13} />} title="Notes" />
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 leading-relaxed">
            {sub.notes}
          </div>
        </section>
      )}
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const SectionHeading = ({
  icon, title, count,
}: { icon: React.ReactNode; title: string; count?: number }) => (
  <div className="mb-3 flex items-center gap-2">
    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-500">
      {icon}
    </span>
    <h2 className="text-[13px] font-semibold text-gray-700">{title}</h2>
    {count !== undefined && (
      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
        {count}
      </span>
    )}
  </div>
);

const FieldCell = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
    <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">{label}</p>
    <p className="mt-1 text-sm font-semibold text-gray-800">{value}</p>
  </div>
);

const AnswerCard = ({ ans, index }: { ans: SubmissionAnswer; index: number }) => {
  const color = typeColor(ans.questionType);
  return (
    <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      {/* Question header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 px-4 py-3">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-600">
            {index}
          </span>
          <div>
            <p className="text-[13px] font-semibold text-gray-800">
              {ans.questionTitle ?? ans.questionId}
            </p>
            {ans.questionDescription && (
              <p className="mt-0.5 text-[11px] text-gray-400">{ans.questionDescription}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {ans.questionType && (
            <span className={cn("rounded-md border px-2 py-0.5 text-[10px] font-semibold", color)}>
              {ans.questionType}
            </span>
          )}
          {ans.wasRequired && (
            <span className="flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-500">
              <CheckCircle2 size={9} />
              Required
            </span>
          )}
        </div>
      </div>
      {/* Answer value */}
      <div className="px-4 py-3">
        <p className="text-sm font-medium text-gray-900">{answerDisplay(ans)}</p>
      </div>
    </div>
  );
};
