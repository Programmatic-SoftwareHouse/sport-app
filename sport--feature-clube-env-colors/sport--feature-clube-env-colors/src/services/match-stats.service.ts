import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  MatchStatsResponse,
  MatchStatMutationResponse,
  MatchStatDeleteResponse,
  MatchGoalRequest,
  MatchShotRequest,
  MatchPassRequest,
  MatchSaveRequest,
  MatchCardRequest,
  MatchDuelRequest,
  MatchCornerRequest,
  MatchOffsideRequest,
  MatchPenaltyRequest,
  MatchSubstitutionRequest,
  MatchFreeKickRequest,
} from "@/services/api/swagger-contract";

type ApiErrorPayload = { message?: string; errors?: { message?: string }[] | null };

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const items = error.response?.data?.errors;
    if (Array.isArray(items) && items.length > 0) {
      const combined = items
        .map((i) => i.message?.trim())
        .filter(Boolean)
        .join(" ");
      if (combined) return combined;
    }
    const msg = error.response?.data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
};

const buildPath = (template: string, params: Record<string, string>) =>
  Object.entries(params).reduce((path, [key, val]) => path.replace(`:${key}`, val), template);

export const matchStatsService = {
  async getStats(matchId: string) {
    try {
      const path = buildPath(endpoints.matches.stats, { matchId });
      const { data } = await apiClient.get<MatchStatsResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load match stats."));
    }
  },

  async addGoal(matchId: string, payload: MatchGoalRequest) {
    try {
      const path = buildPath(endpoints.matches.goals, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add goal."));
    }
  },
  async updateGoal(matchId: string, id: string, payload: MatchGoalRequest) {
    try {
      const path = buildPath(endpoints.matches.goalById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update goal."));
    }
  },
  async deleteGoal(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.goalById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete goal."));
    }
  },

  async addShot(matchId: string, payload: MatchShotRequest) {
    try {
      const path = buildPath(endpoints.matches.shots, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add shot."));
    }
  },
  async updateShot(matchId: string, id: string, payload: MatchShotRequest) {
    try {
      const path = buildPath(endpoints.matches.shotById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update shot."));
    }
  },
  async deleteShot(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.shotById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete shot."));
    }
  },

  async addShotOnGoal(matchId: string, payload: MatchShotRequest) {
    try {
      const path = buildPath(endpoints.matches.shotsOnGoal, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add shot on goal."));
    }
  },
  async updateShotOnGoal(matchId: string, id: string, payload: MatchShotRequest) {
    try {
      const path = buildPath(endpoints.matches.shotOnGoalById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update shot on goal."));
    }
  },
  async deleteShotOnGoal(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.shotOnGoalById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete shot on goal."));
    }
  },

  async addPass(matchId: string, payload: MatchPassRequest) {
    try {
      const path = buildPath(endpoints.matches.passes, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add pass."));
    }
  },
  async updatePass(matchId: string, id: string, payload: MatchPassRequest) {
    try {
      const path = buildPath(endpoints.matches.passById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update pass."));
    }
  },
  async deletePass(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.passById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete pass."));
    }
  },

  async addSave(matchId: string, payload: MatchSaveRequest) {
    try {
      const path = buildPath(endpoints.matches.saves, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add save."));
    }
  },
  async updateSave(matchId: string, id: string, payload: MatchSaveRequest) {
    try {
      const path = buildPath(endpoints.matches.saveById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update save."));
    }
  },
  async deleteSave(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.saveById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete save."));
    }
  },

  async addYellowCard(matchId: string, payload: MatchCardRequest) {
    try {
      const path = buildPath(endpoints.matches.yellowCards, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add yellow card."));
    }
  },
  async updateYellowCard(matchId: string, id: string, payload: MatchCardRequest) {
    try {
      const path = buildPath(endpoints.matches.yellowCardById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update yellow card."));
    }
  },
  async deleteYellowCard(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.yellowCardById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete yellow card."));
    }
  },

  async addRedCard(matchId: string, payload: MatchCardRequest) {
    try {
      const path = buildPath(endpoints.matches.redCards, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add red card."));
    }
  },
  async updateRedCard(matchId: string, id: string, payload: MatchCardRequest) {
    try {
      const path = buildPath(endpoints.matches.redCardById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update red card."));
    }
  },
  async deleteRedCard(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.redCardById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete red card."));
    }
  },

  async addDuel(matchId: string, payload: MatchDuelRequest) {
    try {
      const path = buildPath(endpoints.matches.duels, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add duel."));
    }
  },
  async updateDuel(matchId: string, id: string, payload: MatchDuelRequest) {
    try {
      const path = buildPath(endpoints.matches.duelById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update duel."));
    }
  },
  async deleteDuel(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.duelById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete duel."));
    }
  },

  async addCorner(matchId: string, payload: MatchCornerRequest) {
    try {
      const path = buildPath(endpoints.matches.corners, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add corner."));
    }
  },
  async updateCorner(matchId: string, id: string, payload: MatchCornerRequest) {
    try {
      const path = buildPath(endpoints.matches.cornerById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update corner."));
    }
  },
  async deleteCorner(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.cornerById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete corner."));
    }
  },

  async addOffside(matchId: string, payload: MatchOffsideRequest) {
    try {
      const path = buildPath(endpoints.matches.offsides, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add offside."));
    }
  },
  async updateOffside(matchId: string, id: string, payload: MatchOffsideRequest) {
    try {
      const path = buildPath(endpoints.matches.offsideById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update offside."));
    }
  },
  async deleteOffside(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.offsideById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete offside."));
    }
  },

  async addPenalty(matchId: string, payload: MatchPenaltyRequest) {
    try {
      const path = buildPath(endpoints.matches.penalties, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add penalty."));
    }
  },
  async updatePenalty(matchId: string, id: string, payload: MatchPenaltyRequest) {
    try {
      const path = buildPath(endpoints.matches.penaltyById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update penalty."));
    }
  },
  async deletePenalty(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.penaltyById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete penalty."));
    }
  },

  async addSubstitution(matchId: string, payload: MatchSubstitutionRequest) {
    try {
      const path = buildPath(endpoints.matches.substitutions, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add substitution."));
    }
  },
  async updateSubstitution(matchId: string, id: string, payload: MatchSubstitutionRequest) {
    try {
      const path = buildPath(endpoints.matches.substitutionById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update substitution."));
    }
  },
  async deleteSubstitution(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.substitutionById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete substitution."));
    }
  },

  async addFreeKick(matchId: string, payload: MatchFreeKickRequest) {
    try {
      const path = buildPath(endpoints.matches.freeKicks, { matchId });
      const { data } = await apiClient.post<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to add free kick."));
    }
  },
  async updateFreeKick(matchId: string, id: string, payload: MatchFreeKickRequest) {
    try {
      const path = buildPath(endpoints.matches.freeKickById, { matchId, id });
      const { data } = await apiClient.patch<MatchStatMutationResponse>(path, payload);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update free kick."));
    }
  },
  async deleteFreeKick(matchId: string, id: string) {
    try {
      const path = buildPath(endpoints.matches.freeKickById, { matchId, id });
      const { data } = await apiClient.delete<MatchStatDeleteResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to delete free kick."));
    }
  },
};
