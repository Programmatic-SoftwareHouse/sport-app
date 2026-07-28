import { type ReactNode, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  CircleDot,
  Globe,
  Hash,
  Mail,
  Phone,
  Text,
  Type,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { genderOptions } from "@/lib/geo-data";
import { cn } from "@/lib/cn";
import type {
  ClubRegistrationFormRecord,
  ClubRegistrationQuestionRecord,
  RegistrationQuestionType,
  RegistrationUserFieldKey,
  SubmitClubRegistrationFormRequest,
} from "@/services/api/swagger-contract";
import { clubLobbyService } from "@/services/club-lobby.service";

type QuestionAnswerValue = string | string[];
type ValidationErrors = Record<string, string>;

const FIELD_LABELS: Record<RegistrationUserFieldKey, string> = {
  FirstName: "First name",
  LastName: "Last name",
  Email: "Email address",
  DateOfBirth: "Date of birth",
  PrimaryPhone: "Phone number",
  SecondaryPhone: "Secondary phone",
  Gender: "Gender",
  Nationality: "Nationality",
  Country: "Country",
  City: "City",
  StateOrRegion: "State / Region",
  StreetAddress: "Street address",
  ZipCode: "ZIP / Postal code",
  CompanyName: "Company",
  EmergencyContactNumber: "Emergency contact",
};

const QUESTION_TYPE_LABELS: Partial<Record<RegistrationQuestionType, string>> = {
  ShortAnswer: "Short answer",
  LongAnswer: "Long answer",
  Number: "Number",
  Email: "Email",
  PhoneNumber: "Phone",
  SingleChoice: "Single choice",
  MultipleChoice: "Multiple choice",
  Date: "Date",
  Country: "Country",
};

const QUESTION_TYPE_ICONS: Partial<Record<RegistrationQuestionType, ReactNode>> = {
  ShortAnswer: <Type size={13} />,
  LongAnswer: <Text size={13} />,
  Number: <Hash size={13} />,
  Email: <Mail size={13} />,
  PhoneNumber: <Phone size={13} />,
  SingleChoice: <CircleDot size={13} />,
  MultipleChoice: <CheckSquare size={13} />,
  Date: <Calendar size={13} />,
  Country: <Globe size={13} />,
};

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const isChoiceQuestionType = (type?: string | null): type is "SingleChoice" | "MultipleChoice" =>
  type === "SingleChoice" || type === "MultipleChoice";

const getInputType = (questionType?: RegistrationQuestionType | null) => {
  switch (questionType) {
    case "Email":
      return "email";
    case "Number":
      return "number";
    case "PhoneNumber":
      return "tel";
    case "Date":
      return "date";
    default:
      return "text";
  }
};

const getQuestionId = (question: ClubRegistrationQuestionRecord): string | null => {
  if (typeof question.id === "string" && isUuid(question.id)) return question.id;
  return null;
};

const PHONE_REGEX = /^\+?[1-9]\d{7,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userFieldErrorKey = (field: RegistrationUserFieldKey) => `user:${field}`;
const questionErrorKey = (questionId: string) => `question:${questionId}`;

const isEmptyAnswer = (answer: QuestionAnswerValue | undefined) =>
  answer == null || answer === "" || (Array.isArray(answer) && answer.length === 0);

const isValidDateInput = (value: string) => {
  if (!value.trim()) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !Number.isNaN(Date.parse(value));
};

const getUserFieldInputType = (field: RegistrationUserFieldKey) => {
  switch (field) {
    case "Email":
      return "email";
    case "DateOfBirth":
      return "date";
    case "PrimaryPhone":
    case "SecondaryPhone":
    case "EmergencyContactNumber":
      return "tel";
    default:
      return "text";
  }
};

const getUserFieldPlaceholder = (field: RegistrationUserFieldKey) => {
  switch (field) {
    case "Email":
      return "name@example.com";
    case "DateOfBirth":
      return "";
    case "PrimaryPhone":
    case "SecondaryPhone":
    case "EmergencyContactNumber":
      return "+962790000000";
    default:
      return "Enter value";
  }
};

const validateUserFieldValue = (field: RegistrationUserFieldKey, rawValue: string) => {
  const value = rawValue.trim();
  if (!value) return null;

  if (field === "Email" && !EMAIL_REGEX.test(value)) return "Please enter a valid email address.";
  if (
    (field === "PrimaryPhone" || field === "SecondaryPhone" || field === "EmergencyContactNumber") &&
    !PHONE_REGEX.test(value)
  ) {
    return "Use valid phone format, for example: +962790000000";
  }
  if (field === "DateOfBirth" && !isValidDateInput(value)) return "Please choose a valid date.";
  if (field === "Gender" && !genderOptions.some((opt) => opt.value === value)) return "Please choose a valid gender option.";
  return null;
};

const validateQuestionAnswer = (
  question: ClubRegistrationQuestionRecord,
  answer: QuestionAnswerValue | undefined,
) => {
  const required = question.isRequired ?? false;
  if (required && isEmptyAnswer(answer)) return "This question is required.";
  if (isEmptyAnswer(answer)) return null;

  if (Array.isArray(answer)) {
    if (question.questionType !== "MultipleChoice") return "Invalid answer format.";
    const optionValues = new Set((question.options ?? []).map((option) => option.value ?? ""));
    const hasUnknownValue = answer.some((value) => !optionValues.has(value));
    return hasUnknownValue ? "Please select a valid option." : null;
  }

  const trimmed = answer.trim();
  switch (question.questionType) {
    case "Email":
      return EMAIL_REGEX.test(trimmed) ? null : "Please enter a valid email address.";
    case "PhoneNumber":
      return PHONE_REGEX.test(trimmed) ? null : "Use valid phone format, for example: +962790000000";
    case "Date":
      return isValidDateInput(trimmed) ? null : "Please choose a valid date.";
    case "Number":
      return Number.isFinite(Number(trimmed)) ? null : "Please enter a valid number.";
    case "SingleChoice": {
      const optionValues = new Set((question.options ?? []).map((option) => option.value ?? ""));
      return optionValues.has(trimmed) ? null : "Please select a valid option.";
    }
    default:
      return null;
  }
};

// ─── Success screen ────────────────────────────────────────────────────────────

const SuccessScreen = ({ form }: { form: ClubRegistrationFormRecord }) => (
  <div className="min-h-screen bg-[#f3f6fc]">
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8f8ef] text-[#166534]">
        <CheckCircle2 size={40} strokeWidth={1.5} />
      </div>
      <h1 className="text-2xl font-bold text-[var(--color-tertiary)]">Registration submitted!</h1>
      <p className="mt-3 text-[#5e6a86]">
        Your response for <strong>{form.title?.trim() || "this form"}</strong> has been recorded. We'll
        be in touch if any follow-up is needed.
      </p>
      <div className="mt-8 rounded-2xl border border-[#e2e9f5] bg-white px-6 py-4 text-sm text-[#7b8baa]">
        You may close this page or share the link with others who need to register.
      </div>
    </main>
  </div>
);

// ─── Main component ────────────────────────────────────────────────────────────

export const ClubLobbyFormSubmitPage = () => {
  const { pushToast } = useToast();
  const params = useParams<{ clubId: string; formId: string }>();
  const clubId = params.clubId ?? "";
  const formId = params.formId ?? "";

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [notes, setNotes] = useState("");
  const [userFieldOverrides, setUserFieldOverrides] = useState<Partial<Record<RegistrationUserFieldKey, string>>>({});
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, QuestionAnswerValue>>({});
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});

  const formQuery = useQuery({
    queryKey: ["club-lobby", "public-form", clubId, formId],
    queryFn: () => clubLobbyService.getFormById(clubId, formId),
    enabled: Boolean(clubId) && Boolean(formId),
  });

  const form = formQuery.data?.data ?? null;

  const submitMutation = useMutation({
    mutationFn: (payload: SubmitClubRegistrationFormRequest) =>
      clubLobbyService.submitForm(clubId, formId, payload),
    onSuccess: (response) => {
      pushToast(response.message ?? "Form submitted successfully.", "success");
      setNotes("");
      setQuestionAnswers({});
      setIsSubmitted(true);
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const allQuestions = useMemo(() => {
    if (!form) return [] as ClubRegistrationQuestionRecord[];
    return (
      form.sections
        ?.flatMap((section) => section.questions ?? [])
        .filter((q): q is ClubRegistrationQuestionRecord => Boolean(q)) ?? []
    );
  }, [form]);

  const totalSections = form?.sections?.length ?? 0;

  const setFieldError = (key: string, message: string | null) => {
    setValidationErrors((current) => {
      if (!message) {
        if (!(key in current)) return current;
        const next = { ...current };
        delete next[key];
        return next;
      }
      return { ...current, [key]: message };
    });
  };

  const updateUserField = (field: RegistrationUserFieldKey, value: string) => {
    setUserFieldOverrides((current) => ({ ...current, [field]: value }));
    setFieldError(userFieldErrorKey(field), validateUserFieldValue(field, value));
  };

  const updateQuestionAnswer = (question: ClubRegistrationQuestionRecord, value: QuestionAnswerValue) => {
    const questionId = getQuestionId(question);
    if (!questionId) return;
    setQuestionAnswers((current) => ({ ...current, [questionId]: value }));
    setFieldError(questionErrorKey(questionId), validateQuestionAnswer(question, value));
  };

  if (!clubId || !formId) {
    return <EmptyState title="Invalid form link" description="This link is missing form information." />;
  }

  if (formQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <PageLoader label="Loading form…" />
      </div>
    );
  }

  if (formQuery.isError || !form) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState
          title="Could not load this form"
          description="The form may not exist, or this endpoint may require authentication."
        />
      </div>
    );
  }

  if (isSubmitted) {
    return <SuccessScreen form={form} />;
  }

  const submit = () => {
    const nextErrors: ValidationErrors = {};

    for (const section of form.sections ?? []) {
      for (const field of section.userFields ?? []) {
        const message = validateUserFieldValue(field, userFieldOverrides[field] ?? "");
        if (message) nextErrors[userFieldErrorKey(field)] = message;
      }
    }

    for (const question of allQuestions) {
      const questionId = getQuestionId(question);
      if (!questionId) continue;
      const message = validateQuestionAnswer(question, questionAnswers[questionId]);
      if (message) nextErrors[questionErrorKey(questionId)] = message;
    }

    setValidationErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      pushToast("Please fix the highlighted fields before submitting.", "error");
      return;
    }

    const payloadQuestionAnswers = allQuestions
      .map((question) => {
        const questionId = getQuestionId(question);
        if (!questionId) return null;
        const answer = questionAnswers[questionId];
        if (answer == null || answer === "" || (Array.isArray(answer) && answer.length === 0)) return null;
        if (Array.isArray(answer)) return { questionId, values: answer };
        return { questionId, value: answer };
      })
      .filter((answer): answer is NonNullable<typeof answer> => Boolean(answer));

    const payloadUserFields = Object.fromEntries(
      Object.entries(userFieldOverrides).filter(
        (entry): entry is [RegistrationUserFieldKey, string] => Boolean(entry[1]?.trim()),
      ),
    ) as Partial<Record<RegistrationUserFieldKey, string>>;

    submitMutation.mutate({
      userFieldOverrides: Object.keys(payloadUserFields).length > 0 ? payloadUserFields : null,
      questionAnswers: payloadQuestionAnswers,
      notes: notes.trim() || null,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f2f6ff] via-[#f8faff] to-white">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">

        {/* ── Form hero ── */}
        <section className="overflow-hidden rounded-3xl bg-[var(--color-tertiary)] text-white shadow-xl shadow-[#0f214c1f]">
          {form.imageUrl?.trim() ? (
            <div className="h-40 overflow-hidden">
              <img
                src={form.imageUrl}
                alt=""
                className="h-full w-full object-cover opacity-80"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).parentElement!.style.display = "none";
                }}
              />
            </div>
          ) : null}
          <div className="px-8 py-8">
            <p className="mb-2 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-wide text-white/90">
              Club registration
            </p>
            <h1 className="text-2xl font-bold">{form.title?.trim() || "Club registration form"}</h1>
            {form.description?.trim() ? (
              <p className="mt-2 text-sm text-[#8aabcf]">{form.description}</p>
            ) : null}
            {totalSections > 0 ? (
              <p className="mt-3 text-xs text-[#5e7fa0]">
                {totalSections} section{totalSections !== 1 ? "s" : ""} ·{" "}
                {allQuestions.length} question{allQuestions.length !== 1 ? "s" : ""}
              </p>
            ) : null}
          </div>
        </section>

        {/* ── Sections ── */}
        {(form.sections ?? []).map((section, sectionIndex) => {
          const hasUserFields = (section.userFields ?? []).length > 0;
          const hasQuestions = (section.questions ?? []).length > 0;
          if (!hasUserFields && !hasQuestions) return null;

          return (
            <section
              key={section.id ?? sectionIndex}
              className="rounded-3xl border border-[#e2e9f5] bg-white shadow-sm"
            >
              {/* Section header */}
              <div className="border-b border-[#f2f5fc] px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white">
                    {sectionIndex + 1}
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[var(--color-tertiary)]">
                      {section.title?.trim() || `Section ${sectionIndex + 1}`}
                    </h2>
                    {section.description?.trim() ? (
                      <p className="text-sm text-[#6f7f9f]">{section.description}</p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Fields */}
              <div className="space-y-4 p-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(section.userFields ?? []).map((field) => {
                    const fieldError = validationErrors[userFieldErrorKey(field)];
                    const value = userFieldOverrides[field] ?? "";
                    const inputType = getUserFieldInputType(field);
                    const isGender = field === "Gender";

                    return (
                      <div key={field} className={cn(isGender ? "md:col-span-2" : "")}>
                        <label className="mb-1.5 block text-sm font-medium text-[var(--color-tertiary)]">
                          {FIELD_LABELS[field] ?? field}
                        </label>

                        {isGender ? (
                          <div className="flex flex-wrap gap-2 rounded-xl border border-[#dde6f7] bg-[#f8fbff] p-2">
                            {genderOptions.map((option) => {
                              const checked = value === option.value;
                              return (
                                <label
                                  key={option.value}
                                  className={cn(
                                    "cursor-pointer rounded-lg border px-3 py-2 text-sm transition",
                                    checked
                                      ? "border-[var(--color-primary)] bg-[#eef3ff] text-[var(--color-primary)]"
                                      : "border-[#dde6f7] bg-white text-[#42516d] hover:border-[#c1d0ec]",
                                  )}
                                >
                                  <input
                                    type="radio"
                                    name={`gender_${section.id ?? sectionIndex}`}
                                    value={option.value}
                                    checked={checked}
                                    className="sr-only"
                                    onChange={() => updateUserField(field, option.value)}
                                  />
                                  {option.label}
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <Input
                            type={inputType}
                            value={value}
                            placeholder={getUserFieldPlaceholder(field)}
                            inputMode={
                              inputType === "tel"
                                ? "tel"
                                : inputType === "email"
                                  ? "email"
                                  : inputType === "number"
                                    ? "numeric"
                                    : undefined
                            }
                            className={cn(fieldError ? "border-[var(--color-secondary)] focus-visible:ring-[var(--color-secondary)]" : "")}
                            onChange={(e) => updateUserField(field, e.target.value)}
                          />
                        )}

                        {fieldError ? (
                          <p className="mt-1.5 text-xs text-[var(--color-secondary)]">{fieldError}</p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {(section.questions ?? []).map((question, questionIndex) => {
                  const questionId = getQuestionId(question);
                  const key = question.id ?? `${sectionIndex}_${questionIndex}`;
                  const answerValue = questionId ? questionAnswers[questionId] : undefined;
                  const errorMessage = questionId ? validationErrors[questionErrorKey(questionId)] : undefined;
                  const isRequired = question.isRequired ?? false;
                  const typeIcon = question.questionType
                    ? QUESTION_TYPE_ICONS[question.questionType]
                    : null;
                  const typeLabel = question.questionType
                    ? QUESTION_TYPE_LABELS[question.questionType]
                    : null;

                  return (
                    <div
                      key={key}
                      className={cn(
                        "rounded-2xl border bg-[#fafbff] p-4",
                        errorMessage
                          ? "border-[var(--color-secondary)]/40"
                          : "border-[#edf1fb]",
                      )}
                    >
                      {/* Question label */}
                      <div className="mb-3">
                        <div className="flex flex-wrap items-start gap-2">
                          <label className="text-sm font-semibold text-[var(--color-tertiary)]">
                            {question.title?.trim() || `Question ${questionIndex + 1}`}
                            {isRequired ? (
                              <span className="ml-1 text-[var(--color-secondary)]">*</span>
                            ) : null}
                          </label>
                          {typeLabel ? (
                            <span className="flex items-center gap-1 rounded-full border border-[#dbe2f2] bg-white px-2 py-0.5 text-[11px] text-[#7b8baa]">
                              {typeIcon}
                              {typeLabel}
                            </span>
                          ) : null}
                        </div>
                        {question.description?.trim() ? (
                          <p className="mt-1 text-xs text-[#7b8baa]">{question.description}</p>
                        ) : null}
                      </div>

                      {/* Question input */}
                      {!questionId ? (
                        <p className="rounded-lg bg-[#fde8ea] px-3 py-2 text-xs text-[var(--color-secondary)]">
                          This question cannot be answered — no question ID was provided by the API.
                        </p>
                      ) : isChoiceQuestionType(question.questionType) ? (
                        question.questionType === "SingleChoice" ? (
                          <div className="space-y-2">
                            {(question.options ?? []).map((option, optionIndex) => {
                              const val = option.value ?? "";
                              const isSelected = answerValue === val;
                              return (
                                <label
                                  key={option.id ?? optionIndex}
                                  className={cn(
                                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition",
                                    isSelected
                                      ? "border-[var(--color-primary)] bg-[#eef3ff] text-[var(--color-primary)]"
                                      : "border-[#e2e9f5] bg-white hover:border-[#c9d5f0]",
                                  )}
                                >
                                  <input
                                    type="radio"
                                    name={questionId}
                                    value={val}
                                    checked={isSelected}
                                    className="accent-[var(--color-primary)]"
                                    onChange={() => updateQuestionAnswer(question, val)}
                                  />
                                  {option.label ?? option.value ?? "Option"}
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {(question.options ?? []).map((option, optionIndex) => {
                              const optionValue = option.value ?? "";
                              const selectedValues = Array.isArray(answerValue) ? answerValue : [];
                              const isChecked = selectedValues.includes(optionValue);
                              return (
                                <label
                                  key={option.id ?? optionIndex}
                                  className={cn(
                                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition",
                                    isChecked
                                      ? "border-[var(--color-primary)] bg-[#eef3ff] text-[var(--color-primary)]"
                                      : "border-[#e2e9f5] bg-white hover:border-[#c9d5f0]",
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    className="accent-[var(--color-primary)]"
                                    onChange={(e) => {
                                      const selectedValues = Array.isArray(answerValue) ? answerValue : [];
                                      const next = e.target.checked
                                        ? [...selectedValues, optionValue]
                                        : selectedValues.filter((v) => v !== optionValue);
                                      updateQuestionAnswer(question, next);
                                    }}
                                  />
                                  {option.label ?? option.value ?? "Option"}
                                </label>
                              );
                            })}
                          </div>
                        )
                      ) : question.questionType === "LongAnswer" ? (
                        <Textarea
                          rows={4}
                          value={typeof answerValue === "string" ? answerValue : ""}
                          className={cn(errorMessage ? "border-[var(--color-secondary)] focus-visible:ring-[var(--color-secondary)]" : "")}
                          onChange={(e) =>
                            updateQuestionAnswer(question, e.target.value)
                          }
                        />
                      ) : (
                        <Input
                          type={getInputType(question.questionType)}
                          value={typeof answerValue === "string" ? answerValue : ""}
                          inputMode={
                            question.questionType === "PhoneNumber"
                              ? "tel"
                              : question.questionType === "Email"
                                ? "email"
                                : question.questionType === "Number"
                                  ? "numeric"
                                  : undefined
                          }
                          className={cn(errorMessage ? "border-[var(--color-secondary)] focus-visible:ring-[var(--color-secondary)]" : "")}
                          onChange={(e) =>
                            updateQuestionAnswer(question, e.target.value)
                          }
                        />
                      )}

                      {errorMessage ? (
                        <p className="mt-2 text-xs text-[var(--color-secondary)]">{errorMessage}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* ── Notes + submit ── */}
        <section className="rounded-3xl border border-[#dfe7f7] bg-white p-6 shadow-sm">
          <label className="mb-1.5 block text-sm font-medium text-[var(--color-tertiary)]">
            Additional notes{" "}
            <span className="font-normal text-[#9aabbf]">(optional)</span>
          </label>
          <Textarea
            rows={3}
            placeholder="Any extra information you'd like to add..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#edf2fc] bg-[#f8faff] px-4 py-3">
            <p className="text-xs text-[#6e7f9d]">
              Fields marked <span className="text-[var(--color-secondary)]">*</span> are required.
            </p>
            <Button
              type="button"
              size="lg"
              isLoading={submitMutation.isPending}
              onClick={submit}
            >
              Submit registration
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
};
