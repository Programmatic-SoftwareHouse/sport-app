import axios from "axios";
import { useSessionStore } from "@/app/store";
import { isSuperAdminToken } from "@/features/authorization/superadmin";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  CreateSportRequest,
  CreateSportResponse,
  DeleteSportResponse,
  SportsListResponse,
  UpdateSportRequest,
  UpdateSportResponse,
} from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type UnknownRecord = Record<string, unknown>;

type AssignmentTreeSportsResponse = {
  success?: boolean;
  message?: string;
  data?: {
    clubId?: string;
    sports?: unknown[];
  } | null;
  errors?: ValidationErrorItem[] | null;
};

type SportListItem = NonNullable<SportsListResponse["data"]>[number];

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const normalizeSportsFromAssignmentTree = (clubId: string, sports: unknown[] | undefined): SportListItem[] =>
  (sports ?? [])
    .map((sport) => {
      if (!isRecord(sport) || typeof sport.id !== "string") return null;
      return {
        id: sport.id,
        name: typeof sport.name === "string" ? sport.name : "Sport",
        description: typeof sport.description === "string" ? sport.description : null,
        type: typeof sport.type === "string" ? sport.type : null,
        isActive: typeof sport.isActive === "boolean" ? sport.isActive : true,
        club: {
          id: clubId,
          name: typeof sport.clubName === "string" ? sport.clubName : "Club",
        },
      } satisfies SportListItem;
    })
    .filter((sport): sport is SportListItem => Boolean(sport));

const getSportsApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

export const sportsService = {
  async getSportsByClub(clubId: string) {
    const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
    if (isSuperAdminToken(token)) {
      const { data } = await apiClient.get<SportsListResponse>(endpoints.sports.list);
      return {
        ...data,
        data: (data.data ?? []).filter((sport) => sport.club.id === clubId),
      } satisfies SportsListResponse;
    }

    const assignmentTreePath = endpoints.sports.assignmentTreeByClub.replace(":clubId", clubId);
    const { data } = await apiClient.get<AssignmentTreeSportsResponse>(assignmentTreePath);
    if (data.success === false) {
      throw new Error(data.message || "Failed to load sports.");
    }

    return {
      success: data.success ?? true,
      message: data.message ?? "Sports loaded successfully.",
      data: normalizeSportsFromAssignmentTree(clubId, data.data?.sports),
      errors: data.errors ?? null,
    } satisfies SportsListResponse;
  },

  async getSports() {
    const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
    if (isSuperAdminToken(token)) {
      const { data } = await apiClient.get<SportsListResponse>(endpoints.sports.list);
      return data;
    }

    const selectedClubId = useSessionStore.getState().selectedClubId ?? localStorage.getItem("sports_club_id");
    if (!selectedClubId) {
      return {
        success: true,
        message: "No selected club.",
        data: [],
        errors: null,
      } satisfies SportsListResponse;
    }

    return this.getSportsByClub(selectedClubId);
  },
  async createSport(payload: CreateSportRequest) {
    try {
      const { data } = await apiClient.post<CreateSportResponse>(endpoints.sports.list, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create sport.");
      }
      return data;
    } catch (error) {
      throw new Error(getSportsApiErrorMessage(error, "Failed to create sport."));
    }
  },
  async updateSport(sportId: string, payload: UpdateSportRequest) {
    try {
      const path = endpoints.sports.byId.replace(":id", sportId);
      const { data } = await apiClient.put<UpdateSportResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update sport.");
      }
      return data;
    } catch (error) {
      throw new Error(getSportsApiErrorMessage(error, "Failed to update sport."));
    }
  },
  async deleteSport(sportId: string) {
    try {
      const path = endpoints.sports.byId.replace(":id", sportId);
      const { data } = await apiClient.delete<DeleteSportResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete sport.");
      }
      return data;
    } catch (error) {
      throw new Error(getSportsApiErrorMessage(error, "Failed to delete sport."));
    }
  },
};
