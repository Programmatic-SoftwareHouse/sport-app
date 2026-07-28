import axios from "axios";
import { useSessionStore } from "@/app/store";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  ClubDetailsResponse,
  ClubSettingsResponse,
  ClubsListResponse,
  CreateClubRequest,
  CreateClubResponse,
  UpdateClubRequest,
  UpdateClubResponse,
} from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type RegenerateInviteResponse = {
  success: boolean;
  message?: string;
  data?: {
    inviteCode?: string | null;
  } | null;
  errors?: ValidationErrorItem[] | null;
};

type VerifyInviteResponse = {
  success: boolean;
  message?: string;
  data?: {
    id?: string | null;
    name?: string | null;
  } | null;
  errors?: ValidationErrorItem[] | null;
};

type JoinClubByInvitePayload = {
  userId: string;
  inviteCode: string;
};

type JoinClubByInviteResponse = {
  success: boolean;
  message?: string;
  data?: unknown;
  errors?: ValidationErrorItem[] | null;
};

type InviteByEmailPayload = {
  email: string;
  firstName: string;
  lastName: string;
};

type InviteByEmailResponse = {
  success: boolean;
  message?: string;
  data?: {
    clubId?: string | null;
    clubName?: string | null;
    email?: string | null;
    existingUser?: boolean | null;
    userId?: string | null;
    contactId?: string | null;
    membershipStatus?: string | null;
    inviteUrl?: string | null;
    invitedAtUtc?: string | null;
  } | null;
  errors?: ValidationErrorItem[] | null;
};

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const decodeJwtPayload = (token: string | null): UnknownRecord | null => {
  if (!token) return null;
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = atob(padded);
    const parsed = JSON.parse(decoded);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const isSuperAdminToken = (token: string | null) => {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;

  const roleClaim = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
  const roles = [
    ...(typeof roleClaim === "string" ? [roleClaim] : []),
    ...(Array.isArray(roleClaim) ? roleClaim.filter((item): item is string => typeof item === "string") : []),
    ...(typeof payload.role === "string" ? [payload.role] : []),
    ...(Array.isArray(payload.roles) ? payload.roles.filter((item): item is string => typeof item === "string") : []),
  ];

  return roles.some((role) => role.toLowerCase().replace(/\s+/g, "") === "superadmin");
};

const normalizeClubsList = (value: unknown): ClubsListResponse["data"] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!isRecord(item)) return null;

      const nestedClub = isRecord(item.club) ? item.club : null;
      const source = nestedClub ?? item;
      if (typeof source.id !== "string") return null;

      const sportsRaw = Array.isArray(source.sports) ? source.sports : [];
      const sports = sportsRaw
        .map((sport) => {
          if (!isRecord(sport) || typeof sport.id !== "string") return null;
          return {
            id: sport.id,
            name: typeof sport.name === "string" ? sport.name : "Sport",
            description: typeof sport.description === "string" ? sport.description : null,
            isActive: typeof sport.isActive === "boolean" ? sport.isActive : true,
          };
        })
        .filter((sport): sport is NonNullable<ClubsListResponse["data"]>[number]["sports"][number] => Boolean(sport));

      return {
        id: source.id,
        name: typeof source.name === "string" ? source.name : "Club",
        description: typeof source.description === "string" ? source.description : null,
        inviteCode: typeof source.inviteCode === "string" ? source.inviteCode : "",
        isActive: typeof source.isActive === "boolean" ? source.isActive : true,
        sports,
      };
    })
    .filter((club): club is NonNullable<ClubsListResponse["data"]>[number] => Boolean(club));
};

const getClubsApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

export const clubsService = {
  async getClubs() {
    const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
    const clubsEndpoint = isSuperAdminToken(token) ? endpoints.clubs.list : endpoints.clubs.userClubsMe;
    const { data } = await apiClient.get<ClubsListResponse>(clubsEndpoint);
    return {
      ...data,
      data: normalizeClubsList(data.data),
    };
  },
  async createClub(payload: CreateClubRequest) {
    try {
      const { data } = await apiClient.post<CreateClubResponse>(endpoints.clubs.list, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create club.");
      }
      return data;
    } catch (error) {
      throw new Error(getClubsApiErrorMessage(error, "Failed to create club."));
    }
  },
  async updateClub(clubId: string, payload: UpdateClubRequest) {
    try {
      const path = endpoints.clubs.byId.replace(":id", clubId);
      const { data } = await apiClient.put<UpdateClubResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update club.");
      }
      return data;
    } catch (error) {
      throw new Error(getClubsApiErrorMessage(error, "Failed to update club."));
    }
  },
  async getClubById(clubId: string) {
    const path = endpoints.clubs.byId.replace(":id", clubId);
    const { data } = await apiClient.get<ClubDetailsResponse>(path);
    return data;
  },
  async getSettings() {
    const { data } = await apiClient.get<ClubSettingsResponse>(endpoints.clubs.settings);
    return data;
  },
  async regenerateInviteCode(clubId: string) {
    try {
      const path = endpoints.clubs.regenerateInvite.replace(":clubId", clubId);
      const { data } = await apiClient.post<RegenerateInviteResponse>(path);
      if (!data.success || !data.data?.inviteCode) {
        throw new Error(data.message || "Failed to regenerate invite code.");
      }
      return data;
    } catch (error) {
      throw new Error(getClubsApiErrorMessage(error, "Failed to regenerate invite code."));
    }
  },
  async verifyInviteCode(inviteCode: string) {
    try {
      const path = endpoints.clubs.verifyInvite.replace(":inviteCode", encodeURIComponent(inviteCode));
      const { data } = await apiClient.get<VerifyInviteResponse>(path);
      if (!data.success || !data.data?.id) {
        throw new Error(data.message || "Invite code is not valid.");
      }
      return data;
    } catch (error) {
      throw new Error(getClubsApiErrorMessage(error, "Failed to verify invite code."));
    }
  },
  async joinClubByInvite(payload: JoinClubByInvitePayload) {
    try {
      const { data } = await apiClient.post<JoinClubByInviteResponse>(endpoints.clubs.joinByInvite, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to join club.");
      }
      return data;
    } catch (error) {
      throw new Error(getClubsApiErrorMessage(error, "Failed to join club."));
    }
  },
  async inviteByEmail(clubId: string, payload: InviteByEmailPayload) {
    try {
      const path = endpoints.clubs.inviteByEmail.replace(":clubId", clubId);
      const { data } = await apiClient.post<InviteByEmailResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to send invite.");
      }
      return data;
    } catch (error) {
      throw new Error(getClubsApiErrorMessage(error, "Failed to send invite."));
    }
  },
};
