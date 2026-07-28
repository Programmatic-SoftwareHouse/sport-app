import type { ReportAuditUser } from "@/types/reports";

export const UNKNOWN_REPORT_USER = "Unknown user";

const uuidLikePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const cleanString = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const isTechnicalIdentifier = (value: string) => !value || value === "unknown-user" || uuidLikePattern.test(value);

export const normalizeReportAuditUser = (value: unknown): ReportAuditUser => {
  if (typeof value === "string") {
    const id = value.trim();
    return {
      id,
      name: id || UNKNOWN_REPORT_USER,
    };
  }

  if (typeof value === "object" && value !== null) {
    const raw = value as Record<string, unknown>;
    const id =
      cleanString(raw.id) ||
      cleanString(raw.userId) ||
      cleanString(raw.createdByUserId) ||
      cleanString(raw.updatedByUserId);
    const name =
      cleanString(raw.name) ||
      cleanString(raw.fullName) ||
      cleanString(raw.userName) ||
      cleanString(raw.username);

    return {
      id,
      name: name || id || UNKNOWN_REPORT_USER,
    };
  }

  return {
    id: "",
    name: UNKNOWN_REPORT_USER,
  };
};

export const createReportAuditUser = (id: string, name?: string | null): ReportAuditUser => ({
  id: id.trim(),
  name: name?.trim() || id.trim() || UNKNOWN_REPORT_USER,
});

export const resolveReportAuditUserName = (
  value: ReportAuditUser | string | null | undefined,
  lookup?: Map<string, string> | Record<string, string>,
) => {
  if (!value) return UNKNOWN_REPORT_USER;

  const normalized = typeof value === "string" ? normalizeReportAuditUser(value) : value;
  const candidateName = normalized.name.trim();
  const lookupName =
    lookup instanceof Map ? lookup.get(normalized.id) : lookup ? lookup[normalized.id] : undefined;

  if (lookupName?.trim()) {
    return lookupName.trim();
  }

  if (candidateName && !isTechnicalIdentifier(candidateName)) {
    return candidateName;
  }

  if (normalized.id && !isTechnicalIdentifier(normalized.id)) {
    return normalized.id;
  }

  return UNKNOWN_REPORT_USER;
};

