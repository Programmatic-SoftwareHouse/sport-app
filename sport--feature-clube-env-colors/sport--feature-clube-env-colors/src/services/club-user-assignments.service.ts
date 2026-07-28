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

type GenericMutationResponse = {
  success?: boolean;
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type UnknownRecord = Record<string, unknown>;

type MemberAssignmentScope = "club" | "sport" | "group" | "team";

type MemberAssignmentRequest = {
  userId: string;
};

type MemberRoleAssignmentRequest = {
  userId: string;
  domainRoleId: string;
};

type AssignUserRequest = {
  userId: string;
  entityId: string;
  domainRoleId: string;
};

export type AssignmentOption = {
  id: string;
  name: string;
};

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const toNonEmptyString = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);

const getApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

const ensureMutationSucceeded = (response: GenericMutationResponse, fallbackMessage: string) => {
  if (response.success === false) {
    throw new Error(response.message || fallbackMessage);
  }
};

const normalizeOptions = (value: unknown): AssignmentOption[] => {
  const source = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : isRecord(value) && Array.isArray(value.data)
        ? value.data
        : [];

  return source
    .map((item) => {
      if (!isRecord(item)) return null;
      const id = toNonEmptyString(item.id) ?? toNonEmptyString(item.userId) ?? toNonEmptyString(item.roleId);
      if (!id) return null;
      const name =
        toNonEmptyString(item.name) ??
        toNonEmptyString(item.displayName) ??
        toNonEmptyString(item.title) ??
        toNonEmptyString(item.roleName) ??
        id;
      return { id, name } satisfies AssignmentOption;
    })
    .filter((item): item is AssignmentOption => Boolean(item));
};

const buildScopePath = (
  scope: Exclude<MemberAssignmentScope, "club">,
  mode: "member" | "role",
  clubId: string,
  entityId: string,
  userId?: string,
  domainRoleId?: string,
) => {
  if (scope === "sport") {
    if (mode === "member") {
      return userId
        ? endpoints.userAssignments.sportMemberByUser.replace(":clubId", clubId).replace(":sportId", entityId).replace(":userId", userId)
        : endpoints.userAssignments.sportMember.replace(":clubId", clubId).replace(":sportId", entityId);
    }
    return userId && domainRoleId
      ? endpoints.userAssignments.sportRoleByUser
          .replace(":clubId", clubId)
          .replace(":sportId", entityId)
          .replace(":domainRoleId", domainRoleId)
          .replace(":userId", userId)
      : endpoints.userAssignments.sportRole.replace(":clubId", clubId).replace(":sportId", entityId);
  }

  if (scope === "group") {
    if (mode === "member") {
      return userId
        ? endpoints.userAssignments.groupMemberByUser.replace(":clubId", clubId).replace(":groupId", entityId).replace(":userId", userId)
        : endpoints.userAssignments.groupMember.replace(":clubId", clubId).replace(":groupId", entityId);
    }
    return userId && domainRoleId
      ? endpoints.userAssignments.groupRoleByUser
          .replace(":clubId", clubId)
          .replace(":groupId", entityId)
          .replace(":domainRoleId", domainRoleId)
          .replace(":userId", userId)
      : endpoints.userAssignments.groupRole.replace(":clubId", clubId).replace(":groupId", entityId);
  }

  if (mode === "member") {
    return userId
      ? endpoints.userAssignments.teamMemberByUser.replace(":clubId", clubId).replace(":teamId", entityId).replace(":userId", userId)
      : endpoints.userAssignments.teamMember.replace(":clubId", clubId).replace(":teamId", entityId);
  }
  return userId && domainRoleId
    ? endpoints.userAssignments.teamRoleByUser
        .replace(":clubId", clubId)
        .replace(":teamId", entityId)
        .replace(":domainRoleId", domainRoleId)
        .replace(":userId", userId)
    : endpoints.userAssignments.teamRole.replace(":clubId", clubId).replace(":teamId", entityId);
};

export const clubUserAssignmentsService = {
  async getDomainRoles(clubId: string) {
    try {
      const { data } = await apiClient.get(endpoints.domainRoles.list, {
        params: { clubId, onlyActive: true },
      });
      return normalizeOptions(isRecord(data) ? data.data ?? data : data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load domain roles."));
    }
  },

  async getClubAssignmentTree(clubId: string) {
    try {
      const path = endpoints.userAssignments.clubAssignmentTree.replace(":clubId", clubId);
      const { data } = await apiClient.get(path);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load assignment tree."));
    }
  },

  async getScopedMembers(scope: Exclude<MemberAssignmentScope, "club">, clubId: string, entityId: string) {
    try {
      const path = buildScopePath(scope, "member", clubId, entityId);
      const { data } = await apiClient.get(path);
      return normalizeOptions(isRecord(data) ? data.data ?? data : data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load scoped members."));
    }
  },

  async assignClubRole(clubId: string, userId: string, domainRoleId: string) {
    try {
      const payload: AssignUserRequest = {
        userId,
        entityId: clubId,
        domainRoleId,
      };
      const { data } = await apiClient.post<GenericMutationResponse>(endpoints.userAssignments.club, payload);
      ensureMutationSucceeded(data, "Failed to assign club role.");
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to assign club role."));
    }
  },

  async removeClubRole(clubId: string, userId: string, domainRoleId: string) {
    try {
      const path = endpoints.userAssignments.clubRoleByUser
        .replace(":clubId", clubId)
        .replace(":userId", userId)
        .replace(":domainRoleId", domainRoleId);
      const { data } = await apiClient.delete<GenericMutationResponse>(path);
      ensureMutationSucceeded(data, "Failed to remove club role.");
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to remove club role."));
    }
  },

  async assignScopedMember(scope: Exclude<MemberAssignmentScope, "club">, clubId: string, entityId: string, userId: string) {
    try {
      const payload: MemberAssignmentRequest = { userId };
      const path = buildScopePath(scope, "member", clubId, entityId);
      const { data } = await apiClient.post<GenericMutationResponse>(path, payload);
      ensureMutationSucceeded(data, "Failed to assign member.");
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to assign member."));
    }
  },

  async removeScopedMember(scope: Exclude<MemberAssignmentScope, "club">, clubId: string, entityId: string, userId: string) {
    try {
      const path = buildScopePath(scope, "member", clubId, entityId, userId);
      const { data } = await apiClient.delete<GenericMutationResponse>(path);
      ensureMutationSucceeded(data, "Failed to remove member.");
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to remove member."));
    }
  },

  async assignScopedRole(
    scope: Exclude<MemberAssignmentScope, "club">,
    clubId: string,
    entityId: string,
    userId: string,
    domainRoleId: string,
  ) {
    try {
      const payload: MemberRoleAssignmentRequest = { userId, domainRoleId };
      const path = buildScopePath(scope, "role", clubId, entityId);
      const { data } = await apiClient.post<GenericMutationResponse>(path, payload);
      ensureMutationSucceeded(data, "Failed to assign role.");
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to assign role."));
    }
  },

  async removeScopedRole(
    scope: Exclude<MemberAssignmentScope, "club">,
    clubId: string,
    entityId: string,
    userId: string,
    domainRoleId: string,
  ) {
    try {
      const path = buildScopePath(scope, "role", clubId, entityId, userId, domainRoleId);
      const { data } = await apiClient.delete<GenericMutationResponse>(path);
      ensureMutationSucceeded(data, "Failed to remove role.");
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to remove role."));
    }
  },
};
