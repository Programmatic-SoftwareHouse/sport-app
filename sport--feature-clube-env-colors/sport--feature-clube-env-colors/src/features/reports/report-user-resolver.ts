import { useSessionStore } from "@/app/store";
import { clubMembersService } from "@/services/club-members.service";
import { profileService } from "@/services/profile.service";
import { decodeJwtSub } from "@/lib/jwt";
import { createReportAuditUser, resolveReportAuditUserName } from "@/features/reports/report-audit";
import type { ReportAuditUser } from "@/types/reports";

export const getCurrentReportUser = async (): Promise<ReportAuditUser> => {
  try {
    const profile = await profileService.getProfile();
    const user = profile.data;
    return createReportAuditUser(user.id, user.userName);
  } catch {
    const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
    const id = decodeJwtSub(token) ?? "unknown-user";
    return createReportAuditUser(id, null);
  }
};

export const getClubReportUserNameLookup = async (clubId: string) => {
  const response = await clubMembersService.getMembers(clubId, "approved");
  return new Map(response.data.map((member) => [member.userId, member.name.trim() || member.userId] as const));
};

export const getReportAuditUserName = (
  value: ReportAuditUser | string | null | undefined,
  lookup?: Map<string, string> | Record<string, string>,
) => resolveReportAuditUserName(value, lookup);

