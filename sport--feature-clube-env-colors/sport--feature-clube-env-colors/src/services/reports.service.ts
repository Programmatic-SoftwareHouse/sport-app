import { useSessionStore } from "@/app/store";
import { clubsService } from "@/services/clubs.service";
import { clubMembersService } from "@/services/club-members.service";
import { deleteReport, getClubReports, getReport, updateReport, createReport } from "@/services/api/firestore-reports";
import type { ClubGroupDetails } from "@/types/models";
import type { CreateReportInput, ReportRecord, UpdateReportInput } from "@/types/reports";

type ReportTargetOption = {
  id: string;
  name: string;
};

const flattenClubGroups = (groups: ClubGroupDetails[]): ClubGroupDetails[] =>
  groups.flatMap((group) => [group, ...flattenClubGroups(group.subGroups ?? [])]);

const decodeUserIdFromToken = (token: string | null): string => {
  if (!token) return "unknown-user";
  try {
    const payload = JSON.parse(atob(token.split(".")[1] ?? ""));
    return payload.sub ?? payload.userId ?? payload.id ?? "unknown-user";
  } catch {
    return "unknown-user";
  }
};

export const reportsService = {
  getCurrentUserId() {
    const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
    return decodeUserIdFromToken(token);
  },

  async getClubReports(clubId: string): Promise<ReportRecord[]> {
    return getClubReports(clubId);
  },

  async getReportById(reportId: string): Promise<ReportRecord | null> {
    return getReport(reportId);
  },

  async createReport(payload: CreateReportInput) {
    return createReport(payload);
  },

  async updateReport(reportId: string, payload: UpdateReportInput) {
    return updateReport(reportId, payload);
  },

  async deleteReport(reportId: string) {
    return deleteReport(reportId);
  },

  async getClubTarget(clubId: string): Promise<ReportTargetOption | null> {
    const clubs = await clubsService.getClubs();
    const club = clubs.data.find((item) => item.id === clubId);
    if (!club) return null;
    return { id: club.id, name: club.name };
  },

  async getGroupTargets(clubId: string, sportId?: string): Promise<ReportTargetOption[]> {
    if (!clubId) return [];
    const clubDetails = await clubsService.getClubById(clubId);
    const sports = clubDetails.data?.sports ?? [];
    const sourceSports = sportId ? sports.filter((sport) => sport.id === sportId) : sports;
    const groups = sourceSports.flatMap((sport) => flattenClubGroups(sport.groups ?? []));
    return groups.map((group) => ({
      id: group.id,
      name: group.name?.trim() || group.id,
    }));
  },

  async getMemberTargets(clubId: string): Promise<ReportTargetOption[]> {
    const response = await clubMembersService.getMembers(clubId, "approved");
    return response.data.map((member) => ({
      id: member.userId,
      name: member.name?.trim() || member.userId,
    }));
  },

  async getGroupMemberTargets(clubId: string, groupId: string): Promise<ReportTargetOption[]> {
    if (!groupId) return [];
    const clubDetails = await clubsService.getClubById(clubId);
    const sports = clubDetails.data?.sports ?? [];
    const allGroups = sports.flatMap((sport) => flattenClubGroups(sport.groups ?? []));
    const targetGroup = allGroups.find((group) => group.id === groupId);
    if (!targetGroup) return [];
    return (targetGroup.members ?? []).map((member) => ({
      id: member.userId,
      name: member.userName?.trim() || member.userId,
    }));
  },
};
