import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  DeleteTeamResponse,
  TeamCreateRequest,
  TeamDetailsResponse,
  TeamMutationResponse,
  TeamRecord,
  TeamsListResponse,
  TeamUpdateRequest,
} from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

const getTeamsApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

const toRelatedEntity = (value: unknown): TeamRecord["group"] => {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const entity = value as Record<string, unknown>;
  const id = typeof entity.id === "string" ? entity.id : undefined;
  const name = typeof entity.name === "string" ? entity.name : null;
  return { id, name };
};

const toTeamRecord = (value: unknown): TeamRecord | null => {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.name !== "string") return null;

  return {
    id: record.id,
    name: record.name,
    description: typeof record.description === "string" ? record.description : null,
    isActive: typeof record.isActive === "boolean" ? record.isActive : null,
    group: toRelatedEntity(record.group),
    sport: toRelatedEntity(record.sport),
    club: toRelatedEntity(record.club),
  };
};

const coerceTeams = (value: unknown): TeamRecord[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(toTeamRecord).filter((item): item is TeamRecord => item !== null);
};

const coerceTeam = (value: unknown): TeamRecord | null => toTeamRecord(value);

export const teamsService = {
  async getTeams() {
    try {
      const { data } = await apiClient.get<TeamsListResponse>(endpoints.teams.list);
      if (!data.success) {
        throw new Error(data.message || "Failed to load teams.");
      }
      return {
        ...data,
        data: coerceTeams(data.data),
      };
    } catch (error) {
      throw new Error(getTeamsApiErrorMessage(error, "Failed to load teams."));
    }
  },
  async getTeamById(teamId: string) {
    try {
      const path = endpoints.teams.byId.replace(":id", teamId);
      const { data } = await apiClient.get<TeamDetailsResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load team details.");
      }
      return {
        ...data,
        data: coerceTeam(data.data),
      };
    } catch (error) {
      throw new Error(getTeamsApiErrorMessage(error, "Failed to load team details."));
    }
  },
  async createTeam(payload: TeamCreateRequest) {
    try {
      const { data } = await apiClient.post<TeamMutationResponse>(endpoints.teams.list, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create team.");
      }
      return {
        ...data,
        data: coerceTeam(data.data),
      };
    } catch (error) {
      throw new Error(getTeamsApiErrorMessage(error, "Failed to create team."));
    }
  },
  async updateTeam(teamId: string, payload: TeamUpdateRequest) {
    try {
      const path = endpoints.teams.byId.replace(":id", teamId);
      const { data } = await apiClient.put<TeamMutationResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update team.");
      }
      return {
        ...data,
        data: coerceTeam(data.data),
      };
    } catch (error) {
      throw new Error(getTeamsApiErrorMessage(error, "Failed to update team."));
    }
  },
  async deleteTeam(teamId: string) {
    try {
      const path = endpoints.teams.byId.replace(":id", teamId);
      const { data } = await apiClient.delete<DeleteTeamResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete team.");
      }
      return data;
    } catch (error) {
      throw new Error(getTeamsApiErrorMessage(error, "Failed to delete team."));
    }
  },
};
