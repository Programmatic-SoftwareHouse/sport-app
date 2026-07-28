import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  LayoutList,
  MessageSquare,
  Users,
} from "lucide-react";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import { clubLobbyService } from "@/services/club-lobby.service";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SubmissionAnswer = {
  questionId: string;
  questionTitle?: string;
  questionDescription?: string;
  questionType?: string;
  wasRequired?: boolean;
  value?: string;
  values?: string[];
};

export type Submission = {
  submissionId: string;
  userName?: string;
  userEmail?: string;
  submittedAtUtc?: string;
  notes?: string;
  fields: Record<string, string>;
  answers: SubmissionAnswer[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const toStr = (v: unknown): string | undefined => (isString(v) ? v : undefined);

const extractList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return [];
  if (Array.isArray(value.items))       return value.items;
  if (Array.isArray(value.submissions)) return value.submissions;
  if (Array.isArray(value.results))     return value.results;
  if (isRecord(value.data))             return extractList(value.data);
  return [];
};

export const parseSubmission = (raw: unknown): Submission | null => {
  if (!isRecord(raw)) return null;

  const submissionId = toStr(raw.submissionId) ?? toStr(raw.id) ?? "";

  const fields: Record<string, string> = {};
  const rawFields = raw.fields ?? raw.userFieldOverrides;
  if (isRecord(rawFields)) {
    for (const [k, v] of Object.entries(rawFields)) {
      if (isString(v) && v.trim()) fields[k] = v;
    }
  } else if (Array.isArray(rawFields)) {
    for (const item of rawFields) {
      if (isRecord(item) && isString(item.key) && isString(item.value) && item.value.trim()) {
        fields[item.key] = item.value;
      }
    }
  }

  const answers: SubmissionAnswer[] = [];
  const rawAnswers = raw.answers ?? raw.questionAnswers;
  if (Array.isArray(rawAnswers)) {
    for (const item of rawAnswers) {
      if (!isRecord(item)) continue;
      const questionId = toStr(item.questionId);
      if (!questionId) continue;
      answers.push({
        questionId,
        questionTitle:       toStr(item.questionTitle),
        questionDescription: toStr(item.questionDescription),
        questionType:        toStr(item.questionType),
        wasRequired:         item.wasRequired === true,
        value:               toStr(item.value),
        values:              Array.isArray(item.values) ? item.values.filter(isString) : undefined,
      });
    }
  }

  const nameFromFields =
    [fields["FirstName"], fields["LastName"]].filter(Boolean).join(" ") || undefined;
  const userName = toStr(raw.userName) ?? nameFromFields;
  const email    = toStr(raw.userEmail) ?? fields["Email"];

  return {
    submissionId,
    userName,
    userEmail:     email,
    submittedAtUtc: toStr(raw.submittedAtUtc) ?? toStr(raw.createdAt) ?? toStr(raw.submittedAt),
    notes:         toStr(raw.notes),
    fields,
    answers,
  };
};

export const FIELD_LABELS: Record<string, string> = {
  FirstName: "First name", LastName: "Last name", Email: "Email",
  DateOfBirth: "Date of birth", PrimaryPhone: "Phone", SecondaryPhone: "Alt phone",
  Gender: "Gender", Nationality: "Nationality", Country: "Country", City: "City",
  StateOrRegion: "State / Region", StreetAddress: "Address", ZipCode: "ZIP code",
  CompanyName: "Company", EmergencyContactNumber: "Emergency contact",
};

export const fieldLabel = (key: string) => FIELD_LABELS[key] ?? key;

export const formatDate = (iso?: string) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(undefined, {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

const answerDisplay = (ans: SubmissionAnswer) =>
  ans.values ? ans.values.join(", ") : (ans.value ?? "—");

// ─── CSV export ───────────────────────────────────────────────────────────────

const exportCsv = (submissions: Submission[], formTitle: string) => {
  if (submissions.length === 0) return;

  const allFieldKeys   = [...new Set(submissions.flatMap((s) => Object.keys(s.fields)))];
  const allQuestions   = [...new Map(
    submissions.flatMap((s) => s.answers.map((a) => [a.questionId, a.questionTitle ?? a.questionId]))
  ).entries()];

  const headers = [
    "Submission ID", "Name", "Email", "Submitted At",
    ...allFieldKeys.map(fieldLabel),
    ...allQuestions.map(([, title]) => title),
    "Notes",
  ];

  const escape = (v?: string) => `"${(v ?? "").replace(/"/g, '""')}"`;

  const rows = submissions.map((s) => [
    escape(s.submissionId),
    escape(s.userName),
    escape(s.userEmail),
    escape(s.submittedAtUtc ? new Date(s.submittedAtUtc).toLocaleString() : ""),
    ...allFieldKeys.map((k) => escape(s.fields[k])),
    ...allQuestions.map(([id]) => {
      const a = s.answers.find((a) => a.questionId === id);
      return escape(a ? answerDisplay(a) : "");
    }),
    escape(s.notes),
  ]);

  const csv    = [headers.map(escape).join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob   = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url    = URL.createObjectURL(blob);
  const link   = document.createElement("a");
  link.href    = url;
  link.download = `${formTitle.replace(/[^a-z0-9]/gi, "_")}_submissions.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

// ─── PDF export ───────────────────────────────────────────────────────────────

type RGB = [number, number, number];
const C: Record<string, RGB> = {
  indigo:      [79,  70,  229],
  indigoLight: [99,  92,  240],
  indigoPale:  [238, 242, 255],
  navy:        [15,  23,  42],
  white:       [255, 255, 255],
  slate50:     [248, 250, 252],
  slate100:    [241, 245, 249],
  slate200:    [226, 232, 240],
  slate400:    [148, 163, 184],
  slate600:    [71,  85,  105],
  slate900:    [15,  23,  42],
  amber50:     [255, 251, 235],
  amber200:    [253, 230, 138],
  amber800:    [146, 64,  14],
  red50:       [254, 242, 242],
  red600:      [220, 38,  38],
};

const loadLogo = (): Promise<string | null> =>
  new Promise((resolve) => {
    fetch("/logo_blue.svg")
      .then((r) => r.text())
      .then((svg) => {
        const blob   = new Blob([svg], { type: "image/svg+xml" });
        const url    = URL.createObjectURL(blob);
        const img    = new Image();
        const canvas = document.createElement("canvas");
        canvas.width  = 375;
        canvas.height = 135;
        img.onload = () => {
          const ctx = canvas.getContext("2d");
          if (!ctx) { URL.revokeObjectURL(url); resolve(null); return; }
          ctx.drawImage(img, 0, 0, 375, 135);
          try { resolve(canvas.toDataURL("image/png")); }
          catch { resolve(null); }
          URL.revokeObjectURL(url);
        };
        img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
        img.src = url;
      })
      .catch(() => resolve(null));
  });

const exportPdf = async (submissions: Submission[], formTitle: string) => {
  if (submissions.length === 0) return;

  const logoDataUrl = await loadLogo();

  const doc   = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const getPages = () =>
    (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  const getLastY = () =>
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  let y = 0;
  const MARGIN  = 14;
  const CARD_X  = MARGIN;
  const CARD_W  = pageW - MARGIN * 2;
  const FOOTER_H = 16;

  const addPage = () => { doc.addPage(); drawRunningHeader(); y = 28; };
  const ensureSpace = (n: number) => { if (y + n > pageH - FOOTER_H - 4) addPage(); };

  // ── Running header (subsequent pages) ──────────────────────────────────────
  const drawRunningHeader = () => {
    doc.setFillColor(...C.indigo);
    doc.rect(0, 0, pageW, 3, "F");
    doc.setFillColor(...C.slate50);
    doc.rect(0, 3, pageW, 18, "F");
    doc.setDrawColor(...C.slate200);
    doc.setLineWidth(0.3);
    doc.line(0, 21, pageW, 21);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.slate600);
    doc.text(formTitle || "Submissions", MARGIN, 14);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.slate400);
    doc.text("SPORTS+", pageW - MARGIN, 14, { align: "right" });
  };

  // ── Footer stamp (called once at end) ──────────────────────────────────────
  const stampFooters = () => {
    const total = getPages();
    for (let p = 1; p <= total; p++) {
      doc.setPage(p);
      doc.setFillColor(...C.slate50);
      doc.rect(0, pageH - FOOTER_H, pageW, FOOTER_H, "F");
      doc.setDrawColor(...C.slate200);
      doc.setLineWidth(0.3);
      doc.line(0, pageH - FOOTER_H, pageW, pageH - FOOTER_H);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.slate400);
      doc.text("SPORTS+  ·  Lobby Submissions", MARGIN, pageH - 5.5);
      doc.text(`${p} / ${total}`, pageW / 2, pageH - 5.5, { align: "center" });
      doc.text(new Date().toLocaleDateString(), pageW - MARGIN, pageH - 5.5, { align: "right" });
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ── PAGE 1: Cover header ──────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  // Top indigo stripe
  doc.setFillColor(...C.indigo);
  doc.rect(0, 0, pageW, 4, "F");

  // White header section
  doc.setFillColor(...C.white);
  doc.rect(0, 4, pageW, 42, "F");

  // Logo (left, vertically centred in header)
  if (logoDataUrl) {
    // Logo natural ratio 375:135 ≈ 2.78:1 → at height 22mm → width ≈ 61mm
    doc.addImage(logoDataUrl, "PNG", MARGIN, 11, 61, 22);
  } else {
    doc.setFillColor(...C.indigo);
    doc.roundedRect(MARGIN, 13, 36, 14, 2, 2, "F");
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    doc.text("SPORTS+", MARGIN + 18, 22.5, { align: "center" });
  }

  // Divider between logo and title text
  doc.setDrawColor(...C.slate200);
  doc.setLineWidth(0.4);
  doc.line(83, 14, 83, 42);

  // Form title (right of divider)
  const titleX = 90;
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.slate900);
  doc.text(formTitle || "Form Submissions", titleX, 24);

  // Meta chips
  const chips = [
    `${submissions.length} submission${submissions.length !== 1 ? "s" : ""}`,
    `Exported ${new Date().toLocaleDateString()}`,
  ];
  let chipX = titleX;
  chips.forEach((label) => {
    const tw = (doc.getStringUnitWidth(label) * 8) / doc.internal.scaleFactor + 5;
    doc.setFillColor(...C.indigoPale);
    doc.roundedRect(chipX, 28, tw, 7, 1.5, 1.5, "F");
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.indigo);
    doc.text(label, chipX + tw / 2, 33, { align: "center" });
    chipX += tw + 3;
  });

  // Bottom border
  doc.setDrawColor(...C.slate200);
  doc.setLineWidth(0.3);
  doc.line(0, 46, pageW, 46);

  // Decorative indigo mini-bar bottom-right of header
  doc.setFillColor(...C.indigo);
  doc.rect(pageW - 60, 44, 60, 2, "F");

  y = 54;

  // ═══════════════════════════════════════════════════════════════════════════
  // ── Submissions ──────────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  submissions.forEach((sub, idx) => {
    ensureSpace(36);

    // ── Card background + left accent ──────────────────────────────────────
    doc.setFillColor(...C.slate50);
    doc.roundedRect(CARD_X, y, CARD_W, 18, 2, 2, "F");
    doc.setFillColor(...C.indigo);
    doc.rect(CARD_X, y, 3.5, 18, "F"); // left accent strip

    // Number badge circle
    doc.setFillColor(...C.indigo);
    doc.circle(CARD_X + 12.5, y + 9, 5.5, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    doc.text(String(idx + 1), CARD_X + 12.5, y + 11.4, { align: "center" });

    // Name
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.slate900);
    doc.text(sub.userName ?? "Anonymous", CARD_X + 22, y + 8);

    // Email
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.slate400);
    if (sub.userEmail) doc.text(sub.userEmail, CARD_X + 22, y + 14);

    // Submitted date — right aligned
    if (sub.submittedAtUtc) {
      const dateStr = formatDate(sub.submittedAtUtc) ?? "";
      doc.setFontSize(7.5);
      doc.setTextColor(...C.slate400);
      doc.text(dateStr, pageW - MARGIN, y + 11, { align: "right" });
    }

    y += 22;

    // ── Profile fields ──────────────────────────────────────────────────────
    const fieldEntries = Object.entries(sub.fields);
    if (fieldEntries.length > 0) {
      sectionLabel(doc, "PROFILE FIELDS", CARD_X + 4, y); y += 4.5;
      autoTable(doc, {
        startY: y,
        head:   [["Field", "Value"]],
        body:   fieldEntries.map(([k, v]) => [fieldLabel(k), v]),
        margin: { left: CARD_X + 4, right: CARD_X + 4 },
        styles:             { fontSize: 8.5, cellPadding: 3, textColor: [30, 30, 40] },
        headStyles:         { fillColor: C.navy, textColor: [255,255,255], fontStyle: "bold", fontSize: 8 },
        alternateRowStyles: { fillColor: C.indigoPale },
        columnStyles:       { 0: { fontStyle: "bold", cellWidth: 42, textColor: C.slate600 } },
        tableLineColor:     C.slate200,
        tableLineWidth:     0.25,
        theme:              "grid",
      });
      y = getLastY() + 5;
    }

    // ── Answers ─────────────────────────────────────────────────────────────
    if (sub.answers.length > 0) {
      sectionLabel(doc, "ANSWERS", CARD_X + 4, y); y += 4.5;
      autoTable(doc, {
        startY: y,
        head:   [["Question", "Type", "Req.", "Answer"]],
        body:   sub.answers.map((a) => [
          a.questionTitle ?? a.questionId,
          a.questionType  ?? "—",
          a.wasRequired ? "✓" : "—",
          answerDisplay(a),
        ]),
        margin: { left: CARD_X + 4, right: CARD_X + 4 },
        styles:             { fontSize: 8.5, cellPadding: 3, textColor: [30, 30, 40] },
        headStyles:         { fillColor: C.indigo, textColor: [255,255,255], fontStyle: "bold", fontSize: 8 },
        alternateRowStyles: { fillColor: C.slate50 },
        columnStyles: {
          0: { cellWidth: 52 },
          1: { cellWidth: 26, textColor: C.indigo },
          2: { cellWidth: 14, halign: "center", textColor: C.indigo },
        },
        tableLineColor: C.slate200,
        tableLineWidth: 0.25,
        theme:          "grid",
      });
      y = getLastY() + 5;
    }

    // ── Notes ───────────────────────────────────────────────────────────────
    if (sub.notes) {
      ensureSpace(16);
      sectionLabel(doc, "NOTES", CARD_X + 4, y); y += 4.5;
      const noteLines = doc.splitTextToSize(sub.notes, CARD_W - 14) as string[];
      const noteH     = noteLines.length * 5 + 8;
      doc.setFillColor(...C.amber50);
      doc.setDrawColor(...C.amber200);
      doc.setLineWidth(0.35);
      doc.roundedRect(CARD_X + 4, y, CARD_W - 8, noteH, 2, 2, "FD");
      // Left amber accent
      doc.setFillColor(251, 146, 60);
      doc.rect(CARD_X + 4, y, 3, noteH, "F");
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.amber800);
      noteLines.forEach((line, li) => {
        doc.text(line, CARD_X + 11, y + 6 + li * 5);
      });
      y += noteH + 5;
    }

    // Divider between submissions
    ensureSpace(4);
    doc.setDrawColor(...C.slate200);
    doc.setLineWidth(0.3);
    doc.line(CARD_X, y, CARD_X + CARD_W, y);
    y += 7;
  });

  stampFooters();
  doc.save(`${formTitle.replace(/[^a-z0-9]/gi, "_")}_submissions.pdf`);
};

const sectionLabel = (doc: jsPDF, text: string, x: number, y: number) => {
  doc.setFontSize(6.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(148, 163, 184);
  doc.text(text, x, y);
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ClubLobbyFormSubmissionsPage = () => {
  usePageTitle("Submissions");
  const navigate       = useNavigate();
  const { formId }     = useParams<{ formId: string }>();
  const selectedClubId = useSessionStore((s) => s.selectedClubId);

  const formQuery = useQuery({
    queryKey: ["club-lobby", "form", selectedClubId, formId],
    queryFn:  () => clubLobbyService.getFormById(selectedClubId!, formId!),
    enabled:  Boolean(selectedClubId) && Boolean(formId),
  });

  const submissionsQuery = useQuery({
    queryKey: ["club-lobby", "submissions", selectedClubId, formId],
    queryFn:  () => clubLobbyService.getSubmissions(selectedClubId!, formId!),
    enabled:  Boolean(selectedClubId) && Boolean(formId),
  });

  const mySubmissionQuery = useQuery({
    queryKey: ["club-lobby", "submissions", "mine", selectedClubId, formId],
    queryFn:  () => clubLobbyService.getMySubmission(selectedClubId!, formId!),
    enabled:  Boolean(selectedClubId) && Boolean(formId),
  });

  const form = formQuery.data?.data;

  if (!selectedClubId)
    return <EmptyState title="Select a club" description="Choose a club from the sidebar to view submissions." />;
  if (formQuery.isLoading || submissionsQuery.isLoading)
    return <PageLoader label="Loading submissions…" />;
  if (formQuery.isError)
    return <EmptyState title="Could not load form" description="Verify your access and try again." />;

  const rawList     = extractList(submissionsQuery.data?.data);
  const submissions = rawList.map(parseSubmission).filter((s): s is Submission => s !== null);
  const myRaw       = mySubmissionQuery.data?.data;
  const mySubmission = myRaw != null ? parseSubmission(myRaw) : null;

  const sectionCount  = form?.sections?.length ?? 0;
  const questionCount = form?.sections?.reduce((a, s) => a + (s.questions?.length ?? 0), 0) ?? 0;
  const formTitle     = form?.title?.trim() || "Form submissions";

  const goToDetail = (sub: Submission) =>
    navigate(`/clubs/lobby/forms/${formId}/submissions/${sub.submissionId}`, { state: sub });

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate("/clubs/lobby")}
            className="mt-0.5 rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            title="Back to lobby"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">{formTitle}</h1>
            <p className="mt-0.5 text-[13px] text-gray-500">All responses collected for this form</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {form?.isPublished !== undefined && (
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                form.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
              )}
            >
              {form.isPublished ? "Published" : "Draft"}
            </span>
          )}

          {submissions.length > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => exportCsv(submissions, formTitle)}
              >
                <Download size={13} />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => void exportPdf(submissions, formTitle)}
              >
                <FileText size={13} />
                Export PDF
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Submissions", value: submissions.length, icon: <Users size={14} /> },
          { label: "Sections",    value: sectionCount,       icon: <LayoutList size={14} /> },
          { label: "Questions",   value: questionCount,      icon: <FileText size={14} /> },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              {stat.icon}
              {stat.label}
            </div>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* ── My submission ── */}
      <div>
        <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-gray-400">
          My submission
        </p>
        {mySubmissionQuery.isLoading ? (
          <p className="text-xs text-gray-400">Loading…</p>
        ) : !mySubmission ? (
          <p className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-400">
            You haven't submitted this form yet.
          </p>
        ) : (
          <SubmissionCard submission={mySubmission} highlight onView={() => goToDetail(mySubmission)} />
        )}
      </div>

      {/* ── All submissions ── */}
      <div>
        <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-gray-400">
          All responses ({submissions.length})
        </p>
        {submissionsQuery.isError ? (
          <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-500">
            Could not load submissions.
          </p>
        ) : submissions.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 py-16 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
              <FileText size={18} className="text-gray-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-700">No submissions yet</p>
              <p className="mt-1 text-sm text-gray-400">
                Responses will appear here once people fill out the form.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {submissions.map((sub, i) => (
              <SubmissionCard
                key={sub.submissionId}
                submission={sub}
                index={i + 1}
                onView={() => goToDetail(sub)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Submission card ──────────────────────────────────────────────────────────

type SubmissionCardProps = {
  submission: Submission;
  index?: number;
  highlight?: boolean;
  onView: () => void;
};

const SubmissionCard = ({ submission, index, highlight, onView }: SubmissionCardProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const fieldEntries   = Object.entries(submission.fields);
  const answerCount    = submission.answers.length;
  const hasDetails     = fieldEntries.length > 0 || answerCount > 0 || Boolean(submission.notes);

  const previewFields  = fieldEntries.slice(0, 3);
  const moreFields     = fieldEntries.length - previewFields.length;
  const previewAnswers = submission.answers.slice(0, 2);
  const moreAnswers    = submission.answers.length - previewAnswers.length;

  const displayName = submission.userName ?? submission.userEmail ?? "Anonymous";
  const submittedAt = formatDate(submission.submittedAtUtc);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border text-sm transition",
        highlight ? "border-blue-200 bg-blue-50/40" : "border-gray-100 bg-white hover:border-gray-200",
      )}
    >
      {/* ── Header row ── */}
      <div className="flex w-full items-center gap-2 px-4 py-3">
        {/* Avatar + name — clickable to expand */}
        <button
          type="button"
          className="flex flex-1 items-center gap-3 text-left"
          onClick={() => hasDetails && setIsOpen(!isOpen)}
          disabled={!hasDetails}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-bold text-gray-600">
            {index ?? "me"}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-800">{displayName}</p>
            {submission.userEmail && submission.userName && (
              <p className="text-[11px] text-gray-400">{submission.userEmail}</p>
            )}
          </div>
        </button>

        {/* Right side: time + View + chevron */}
        <div className="flex shrink-0 items-center gap-2 text-[12px] text-gray-400">
          {submittedAt && <span className="hidden sm:block">{submittedAt}</span>}
          <button
            type="button"
            onClick={onView}
            className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <ExternalLink size={11} />
            View
          </button>
          {hasDetails && (
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="rounded p-0.5 transition hover:bg-gray-100"
            >
              {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>
      </div>

      {/* ── Brief summary — shown when collapsed ── */}
      {!isOpen && hasDetails && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-3">
          {previewFields.map(([key, value]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600"
            >
              <span className="text-gray-400">{fieldLabel(key)}:</span>
              <span className="font-medium">{value}</span>
            </span>
          ))}
          {moreFields > 0 && (
            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] text-gray-400">
              +{moreFields} more field{moreFields !== 1 ? "s" : ""}
            </span>
          )}
          {previewAnswers.map((ans) => (
            <span
              key={ans.questionId}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-700"
            >
              <MessageSquare size={9} />
              <span className="text-indigo-400">{ans.questionTitle ?? "Q"}:</span>
              <span className="font-medium">{answerDisplay(ans)}</span>
            </span>
          ))}
          {moreAnswers > 0 && (
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-400">
              +{moreAnswers} more answer{moreAnswers !== 1 ? "s" : ""}
            </span>
          )}
          {submission.notes && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] text-amber-600">
              Note: {submission.notes.length > 40 ? submission.notes.slice(0, 40) + "…" : submission.notes}
            </span>
          )}
        </div>
      )}

      {/* ── Expanded detail ── */}
      {isOpen && hasDetails && (
        <div className="space-y-4 border-t border-gray-100 px-4 pb-5 pt-4">
          {fieldEntries.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Profile fields
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {fieldEntries.map(([key, value]) => (
                  <div key={key} className="rounded-lg bg-gray-50 px-3 py-2">
                    <p className="text-[11px] text-gray-400">{fieldLabel(key)}</p>
                    <p className="mt-0.5 text-sm font-medium text-gray-800">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {submission.answers.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Answers ({submission.answers.length})
              </p>
              <div className="space-y-2">
                {submission.answers.map((ans) => (
                  <div key={ans.questionId} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[12px] font-semibold text-gray-700">
                        {ans.questionTitle ?? ans.questionId}
                      </p>
                      {ans.questionType && (
                        <span className="rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
                          {ans.questionType}
                        </span>
                      )}
                      {ans.wasRequired && (
                        <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-400">
                          required
                        </span>
                      )}
                    </div>
                    {ans.questionDescription && (
                      <p className="mt-0.5 text-[11px] text-gray-400">{ans.questionDescription}</p>
                    )}
                    <p className="mt-1.5 text-sm font-medium text-gray-900">{answerDisplay(ans)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {submission.notes && (
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">Notes</p>
              <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-800">{submission.notes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
