import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  CreateTournamentResponse,
  DeleteTournamentResponse,
  PatchTournamentResponse,
  TournamentCreateRequest,
  TournamentDetailsResponse,
  TournamentPatchRequest,
  TournamentSummary,
  TournamentUpdateRequest,
  TournamentsListResponse,
  UpdateTournamentResponse,
} from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

const getTournamentsApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

const byClubPath = (clubId: string) => endpoints.tournaments.byClub.replace(":clubId", clubId);
const byIdPath = (clubId: string, tournamentId: string) =>
  endpoints.tournaments.byId.replace(":clubId", clubId).replace(":tournamentId", tournamentId);

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const normalizeTournament = (value: unknown): TournamentSummary | null => {
  if (!isRecord(value) || typeof value.id !== "string") {
    return null;
  }

  return {
    id: value.id,
    clubId: typeof value.clubId === "string" ? value.clubId : undefined,
    name: typeof value.name === "string" || value.name === null ? value.name : null,
    season: typeof value.season === "string" || value.season === null ? value.season : null,
    format: typeof value.format === "string" || value.format === null ? value.format : null,
    status: typeof value.status === "string" || value.status === null ? value.status : null,
    rules: isRecord(value.rules) ? value.rules : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
  };
};

const coerceTournamentList = (value: unknown): TournamentSummary[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeTournament).filter((item): item is TournamentSummary => Boolean(item));
  }

  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.map(normalizeTournament).filter((item): item is TournamentSummary => Boolean(item));
  }

  return [];
};

export const tournamentsService = {
  async getTournaments(clubId: string) {
    try {
      const { data } = await apiClient.get<TournamentsListResponse>(byClubPath(clubId));
      return {
        ...data,
        data: coerceTournamentList(data.data),
      };
    } catch (error) {
      throw new Error(getTournamentsApiErrorMessage(error, "Failed to load tournaments."));
    }
  },

  async getTournamentById(clubId: string, tournamentId: string) {
    try {
      const { data } = await apiClient.get<TournamentDetailsResponse>(byIdPath(clubId, tournamentId));
      const normalized = normalizeTournament(data.data);
      return { ...data, data: normalized };
    } catch (error) {
      throw new Error(getTournamentsApiErrorMessage(error, "Failed to load tournament details."));
    }
  },

  async createTournament(clubId: string, payload: TournamentCreateRequest) {
    try {
      const { data } = await apiClient.post<CreateTournamentResponse>(byClubPath(clubId), payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create tournament.");
      }
      return data;
    } catch (error) {
      throw new Error(getTournamentsApiErrorMessage(error, "Failed to create tournament."));
    }
  },

  async updateTournament(clubId: string, tournamentId: string, payload: TournamentUpdateRequest) {
    try {
      const { data } = await apiClient.put<UpdateTournamentResponse>(byIdPath(clubId, tournamentId), payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update tournament.");
      }
      return data;
    } catch (error) {
      throw new Error(getTournamentsApiErrorMessage(error, "Failed to update tournament."));
    }
  },

  async patchTournament(clubId: string, tournamentId: string, payload: TournamentPatchRequest) {
    try {
      const { data } = await apiClient.patch<PatchTournamentResponse>(byIdPath(clubId, tournamentId), payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to patch tournament.");
      }
      return data;
    } catch (error) {
      throw new Error(getTournamentsApiErrorMessage(error, "Failed to patch tournament."));
    }
  },

  async deleteTournament(clubId: string, tournamentId: string) {
    try {
      const { data } = await apiClient.delete<DeleteTournamentResponse>(byIdPath(clubId, tournamentId));
      if (!data.success) {
        throw new Error(data.message || "Failed to delete tournament.");
      }
      return data;
    } catch (error) {
      throw new Error(getTournamentsApiErrorMessage(error, "Failed to delete tournament."));
    }
  },
};
