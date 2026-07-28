import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  DeleteMatchResponse,
  MatchCreateRequest,
  MatchDetailsResponse,
  MatchListResponse,
  MatchMutationResponse,
  MatchRecord,
  MatchUpdateRequest,
} from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const getMatchesApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

const normalizeMatchRecord = (value: unknown): MatchRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") {
    return null;
  }

  return {
    id: value.id,
    clubId: typeof value.clubId === "string" ? value.clubId : null,
    homeTeam: isRecord(value.homeTeam) ? value.homeTeam : isRecord(value.homeTeamDetail) ? value.homeTeamDetail : null,
    awayTeam: isRecord(value.awayTeam) ? value.awayTeam : isRecord(value.awayTeamDetail) ? value.awayTeamDetail : null,
    isExternalOpponent: typeof value.isExternalOpponent === "boolean" ? value.isExternalOpponent : null,
    externalOpponentName: typeof value.externalOpponentName === "string" ? value.externalOpponentName : null,
    scheduledAtUtc: typeof value.scheduledAtUtc === "string" ? value.scheduledAtUtc : null,
    endsAtUtc: typeof value.endsAtUtc === "string" ? value.endsAtUtc : null,
    location: typeof value.location === "string" ? value.location : null,
    notes: typeof value.notes === "string" ? value.notes : null,
    homeFormationId: typeof value.homeFormationId === "string" ? value.homeFormationId : null,
    awayFormationId: typeof value.awayFormationId === "string" ? value.awayFormationId : null,
    homeSquadId: typeof value.homeSquadId === "string" ? value.homeSquadId : null,
    awaySquadId: typeof value.awaySquadId === "string" ? value.awaySquadId : null,
    homeScore: typeof value.homeScore === "number" ? value.homeScore : null,
    awayScore: typeof value.awayScore === "number" ? value.awayScore : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
  };
};

const coerceMatchList = (value: unknown): MatchRecord[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeMatchRecord).filter((item): item is MatchRecord => Boolean(item));
  }

  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.map(normalizeMatchRecord).filter((item): item is MatchRecord => Boolean(item));
  }

  return [];
};

export const matchesService = {
  async getMatches() {
    try {
      const { data } = await apiClient.get<MatchListResponse>(endpoints.matches.list);
      return {
        ...data,
        data: coerceMatchList(data.data),
      };
    } catch (error) {
      throw new Error(getMatchesApiErrorMessage(error, "Failed to load matches."));
    }
  },
  async getMatchById(matchId: string) {
    try {
      const path = endpoints.matches.byId.replace(":id", matchId);
      const { data } = await apiClient.get<MatchDetailsResponse>(path);
      return {
        ...data,
        data: normalizeMatchRecord(data.data),
      };
    } catch (error) {
      throw new Error(getMatchesApiErrorMessage(error, "Failed to load match details."));
    }
  },
  async createMatch(payload: MatchCreateRequest) {
    try {
      const { data } = await apiClient.post<MatchMutationResponse>(endpoints.matches.list, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create match.");
      }
      return {
        ...data,
        data: normalizeMatchRecord(data.data),
      };
    } catch (error) {
      throw new Error(getMatchesApiErrorMessage(error, "Failed to create match."));
    }
  },
  async updateMatch(matchId: string, payload: MatchUpdateRequest) {
    try {
      const path = endpoints.matches.byId.replace(":id", matchId);
      const { data } = await apiClient.put<MatchMutationResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update match.");
      }
      return {
        ...data,
        data: normalizeMatchRecord(data.data),
      };
    } catch (error) {
      throw new Error(getMatchesApiErrorMessage(error, "Failed to update match."));
    }
  },
  async deleteMatch(matchId: string) {
    try {
      const path = endpoints.matches.byId.replace(":id", matchId);
      const { data } = await apiClient.delete<DeleteMatchResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete match.");
      }
      return data;
    } catch (error) {
      throw new Error(getMatchesApiErrorMessage(error, "Failed to delete match."));
    }
  },
};
