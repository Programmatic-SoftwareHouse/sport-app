import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  DeleteGroupResponse,
  GroupCreateRequest,
  GroupDetailsResponse,
  GroupListResponse,
  GroupMutationResponse,
  GroupRecord,
  GroupsListResponse,
  GroupUpdateRequest,
  JsonPatchOperation,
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

const getGroupsApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

const normalizeGroupRecord = (value: unknown): GroupRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") {
    return null;
  }

  const rawSubGroups = Array.isArray(value.subGroups)
    ? value.subGroups
    : Array.isArray(value.children)
      ? value.children
      : [];

  return {
    id: value.id,
    name: typeof value.name === "string" ? value.name : null,
    description: typeof value.description === "string" ? value.description : null,
    sportId: typeof value.sportId === "string" ? value.sportId : null,
    parentGroupId: typeof value.parentGroupId === "string" ? value.parentGroupId : null,
    isActive: typeof value.isActive === "boolean" ? value.isActive : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
    subGroups: rawSubGroups.map(normalizeGroupRecord).filter((group): group is GroupRecord => Boolean(group)),
  };
};

const coerceGroupList = (value: unknown): GroupRecord[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeGroupRecord).filter((group): group is GroupRecord => Boolean(group));
  }

  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.map(normalizeGroupRecord).filter((group): group is GroupRecord => Boolean(group));
  }

  if (value == null) {
    return [];
  }

  const single = normalizeGroupRecord(value);
  return single ? [single] : [];
};

export const groupsService = {
  async getGroupsBySportId(sportId: string) {
    try {
      const { data } = await apiClient.get<GroupsListResponse>(endpoints.groups.list, {
        params: { sportId },
      });
      if (!data.success) {
        throw new Error(data.message || "Failed to load groups.");
      }
      return data;
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to load groups."));
    }
  },
  async getGroups(filters?: { sportId?: string; parentId?: string }) {
    try {
      const { data } = await apiClient.get<GroupListResponse>(endpoints.groups.list, {
        params: {
          sportId: filters?.sportId,
          parentId: filters?.parentId,
        },
      });
      if (!data.success) {
        throw new Error(data.message || "Failed to load groups.");
      }
      return {
        ...data,
        data: coerceGroupList(data.data),
      };
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to load groups."));
    }
  },
  async getGroupById(groupId: string) {
    try {
      const path = endpoints.groups.byId.replace(":id", groupId);
      const { data } = await apiClient.get<GroupDetailsResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load group details.");
      }
      return {
        ...data,
        data: normalizeGroupRecord(data.data),
      };
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to load group details."));
    }
  },
  async getGroupTree(groupId: string) {
    try {
      const path = endpoints.groups.treeById.replace(":id", groupId);
      const { data } = await apiClient.get<GroupDetailsResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load group tree.");
      }
      return {
        ...data,
        data: normalizeGroupRecord(data.data),
      };
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to load group tree."));
    }
  },
  async createGroup(payload: GroupCreateRequest) {
    try {
      const { data } = await apiClient.post<GroupMutationResponse>(endpoints.groups.list, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create group.");
      }
      return {
        ...data,
        data: normalizeGroupRecord(data.data),
      };
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to create group."));
    }
  },
  async updateGroup(groupId: string, payload: GroupUpdateRequest) {
    try {
      const path = endpoints.groups.byId.replace(":id", groupId);
      const { data } = await apiClient.put<GroupMutationResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update group.");
      }
      return {
        ...data,
        data: normalizeGroupRecord(data.data),
      };
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to update group."));
    }
  },
  async patchGroup(groupId: string, payload: JsonPatchOperation[]) {
    try {
      const path = endpoints.groups.byId.replace(":id", groupId);
      const { data } = await apiClient.patch<GroupMutationResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to patch group.");
      }
      return {
        ...data,
        data: normalizeGroupRecord(data.data),
      };
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to patch group."));
    }
  },
  async deleteGroup(groupId: string) {
    try {
      const path = endpoints.groups.byId.replace(":id", groupId);
      const { data } = await apiClient.delete<DeleteGroupResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete group.");
      }
      return data;
    } catch (error) {
      throw new Error(getGroupsApiErrorMessage(error, "Failed to delete group."));
    }
  },
};
