import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type ClubMemberMutationResponse = {
  success?: boolean;
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type ClubMembersListResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
  errors?: ValidationErrorItem[] | null;
};

type UnknownRecord = Record<string, unknown>;

export type ClubMemberRecord = {
  userId: string;
  name: string;
  email: string;
  status: string;
  joinedAt: string | null;
  roles: string[];
};

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const getClubMembersApiErrorMessage = (error: unknown, fallbackMessage: string) => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const errorItems = error.response?.data?.errors;
    if (Array.isArray(errorItems) && errorItems.length > 0) {
      const combined = errorItems
        .map((item) => item.message?.trim())
        .filter((message): message is string => Boolean(message))
        .join(" ");
      if (combined) {
        return combined;
      }
    }

    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
};

const normalizeStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map((item) => {
          if (typeof item === "string") return item;
          if (isRecord(item) && typeof item.name === "string") return item.name;
          if (isRecord(item) && typeof item.id === "string") return item.id;
          return null;
        })
        .filter((item): item is string => Boolean(item))
    : [];

const pickString = (...candidates: unknown[]) =>
  candidates.find((candidate): candidate is string => typeof candidate === "string" && candidate.trim()) ?? null;

const joinNameParts = (...parts: unknown[]) => {
  const normalized = parts
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);
  return normalized.length > 0 ? normalized.join(" ") : null;
};

const normalizeMemberRecord = (value: unknown): ClubMemberRecord | null => {
  if (!isRecord(value)) {
    return null;
  }

  const nestedUser = isRecord(value.user) ? value.user : null;
  const nestedProfile = isRecord(value.profile) ? value.profile : null;

  const userIdCandidates = [value.userId, value.id, value.memberId, nestedUser?.id, nestedProfile?.id];
  const userId = userIdCandidates.find((candidate): candidate is string => typeof candidate === "string" && candidate.trim());
  if (!userId) {
    return null;
  }

  const explicitName = pickString(
    value.fullName,
    value.name,
    value.userName,
    value.username,
    nestedUser?.fullName,
    nestedUser?.name,
    nestedUser?.userName,
    nestedUser?.username,
    nestedProfile?.fullName,
    nestedProfile?.name,
    nestedProfile?.userName,
    nestedProfile?.username,
  );
  const nameFromParts = joinNameParts(
    value.firstName,
    value.lastName,
    nestedUser?.firstName,
    nestedUser?.lastName,
    nestedProfile?.firstName,
    nestedProfile?.lastName,
  );
  const name = explicitName ?? nameFromParts ?? userId;

  const email = pickString(value.email, value.userEmail, nestedUser?.email, nestedUser?.userEmail, nestedProfile?.email) ?? "-";

  const status =
    (typeof value.status === "string" && value.status.trim()) ||
    (typeof value.membershipStatus === "string" && value.membershipStatus.trim()) ||
    "Unknown";

  const joinedAtCandidate =
    (typeof value.joinedAt === "string" && value.joinedAt) ||
    (typeof value.createdAt === "string" && value.createdAt) ||
    (typeof value.approvedAt === "string" && value.approvedAt) ||
    null;

  return {
    userId,
    name,
    email,
    status,
    joinedAt: joinedAtCandidate,
    roles: normalizeStringArray(value.roles),
  };
};

const coerceMembersList = (value: unknown): ClubMemberRecord[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeMemberRecord).filter((member): member is ClubMemberRecord => Boolean(member));
  }

  if (isRecord(value)) {
    const nestedArray =
      (Array.isArray(value.items) && value.items) ||
      (Array.isArray(value.members) && value.members) ||
      (Array.isArray(value.data) && value.data) ||
      null;

    if (nestedArray) {
      return nestedArray.map(normalizeMemberRecord).filter((member): member is ClubMemberRecord => Boolean(member));
    }
  }

  return [];
};

const resolveMemberPath = (path: string, clubId: string, userId?: string) => {
  const withClub = path.replace(":clubId", clubId);
  return userId ? withClub.replace(":userId", userId) : withClub;
};

const ensureMutationSucceeded = (response: ClubMemberMutationResponse, fallbackMessage: string) => {
  if (response.success === false) {
    throw new Error(response.message || fallbackMessage);
  }
};

export const clubMembersService = {
  async getMembers(clubId: string, status?: string) {
    try {
      const path = resolveMemberPath(endpoints.clubs.members, clubId);
      const { data } = await apiClient.get<ClubMembersListResponse>(path, {
        params: { status: status && status !== "all" ? status : undefined },
      });
      if (data.success === false) {
        throw new Error(data.message || "Failed to load club members.");
      }

      return {
        ...data,
        data: coerceMembersList(data.data),
      };
    } catch (error) {
      throw new Error(getClubMembersApiErrorMessage(error, "Failed to load club members."));
    }
  },

  async approveMember(clubId: string, userId: string) {
    try {
      const path = resolveMemberPath(endpoints.clubs.memberApprove, clubId, userId);
      const { data } = await apiClient.post<ClubMemberMutationResponse>(path);
      ensureMutationSucceeded(data, "Failed to approve member.");
      return data;
    } catch (error) {
      throw new Error(getClubMembersApiErrorMessage(error, "Failed to approve member."));
    }
  },

  async rejectMember(clubId: string, userId: string) {
    try {
      const path = resolveMemberPath(endpoints.clubs.memberReject, clubId, userId);
      const { data } = await apiClient.post<ClubMemberMutationResponse>(path);
      ensureMutationSucceeded(data, "Failed to reject member.");
      return data;
    } catch (error) {
      throw new Error(getClubMembersApiErrorMessage(error, "Failed to reject member."));
    }
  },

  async removeMember(clubId: string, userId: string) {
    try {
      const path = resolveMemberPath(endpoints.clubs.memberByUserId, clubId, userId);
      const { data } = await apiClient.delete<ClubMemberMutationResponse>(path);
      ensureMutationSucceeded(data, "Failed to remove member.");
      return data;
    } catch (error) {
      throw new Error(getClubMembersApiErrorMessage(error, "Failed to remove member."));
    }
  },
};
