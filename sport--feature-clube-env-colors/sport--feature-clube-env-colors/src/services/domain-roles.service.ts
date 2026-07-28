import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";

type ValidationErrorItem = { message?: string };

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type GenericMutationResponse = {
  success?: boolean;
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

export type DomainRole = {
  id: string;
  name: string;
  displayName?: string | null;
  isActive: boolean;
  isDefault?: boolean | null;
  clubId?: string | null;
};

export type DomainFeature = {
  id: string;
  name: string;
  description?: string | null;
};

export type CreateDomainRolePayload = {
  clubId: string;
  name: string;
  isActive?: boolean;
};

export type UpdateDomainRolePayload = {
  clubId: string;
  name?: string;
  isActive?: boolean;
};

type UnknownRecord = Record<string, unknown>;

const isRecord = (v: unknown): v is UnknownRecord => typeof v === "object" && v !== null;
const toStr = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const items = error.response?.data?.errors;
    if (Array.isArray(items) && items.length > 0) {
      const combined = items
        .map((i) => i.message?.trim())
        .filter((m): m is string => Boolean(m))
        .join(" ");
      if (combined) return combined;
    }
    const msg = error.response?.data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
};

const normalizeRole = (item: unknown): DomainRole | null => {
  if (!isRecord(item)) return null;
  const id = toStr(item.id);
  if (!id) return null;
  return {
    id,
    name: toStr(item.name) ?? toStr(item.displayName) ?? toStr(item.roleName) ?? id,
    displayName: toStr(item.displayName) ?? null,
    isActive: typeof item.isActive === "boolean" ? item.isActive : true,
    isDefault: typeof item.isDefault === "boolean" ? item.isDefault : null,
    clubId: toStr(item.clubId) ?? null,
  };
};

const normalizeFeature = (item: unknown): DomainFeature | null => {
  if (!isRecord(item)) return null;
  const id = toStr(item.id) ?? toStr(item.featureId);
  if (!id) return null;
  return {
    id,
    name: toStr(item.name) ?? toStr(item.featureName) ?? toStr(item.displayName) ?? id,
    description: toStr(item.description) ?? null,
  };
};

const toArray = (data: unknown): unknown[] => {
  if (Array.isArray(data)) return data;
  if (isRecord(data)) {
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.items)) return data.items;
  }
  return [];
};

export const domainRolesService = {
  async getRoles(clubId: string, onlyActive = false): Promise<DomainRole[]> {
    try {
      const { data } = await apiClient.get(endpoints.domainRoles.list, {
        params: { clubId, onlyActive, includeTemplates: false },
      });
      return toArray(data).map(normalizeRole).filter((r): r is DomainRole => r !== null);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load domain roles."));
    }
  },

  async createRole(payload: CreateDomainRolePayload): Promise<GenericMutationResponse> {
    try {
      const { data } = await apiClient.post<GenericMutationResponse>(
        endpoints.domainRoles.create,
        payload,
        { params: { clubId: payload.clubId } },
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create role."));
    }
  },

  async updateRole(id: string, payload: UpdateDomainRolePayload): Promise<GenericMutationResponse> {
    try {
      const path = endpoints.domainRoles.update.replace(":id", id);
      const { data } = await apiClient.put<GenericMutationResponse>(path, payload, {
        params: { clubId: payload.clubId },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to update role."));
    }
  },

  async deleteRole(id: string, clubId: string): Promise<GenericMutationResponse> {
    try {
      const path = endpoints.domainRoles.delete.replace(":id", id);
      const { data } = await apiClient.delete<GenericMutationResponse>(path, {
        params: { clubId },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to delete role."));
    }
  },

  async syncDefaults(): Promise<GenericMutationResponse> {
    try {
      const { data } = await apiClient.post<GenericMutationResponse>(
        endpoints.domainRoles.syncDefaults,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to sync default roles."));
    }
  },

  async restoreDefaults(id: string, clubId: string): Promise<GenericMutationResponse> {
    try {
      const path = endpoints.domainRoles.restoreDefaults.replace(":id", id);
      const { data } = await apiClient.post<GenericMutationResponse>(path, null, {
        params: { clubId },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to restore role defaults."));
    }
  },

  async getAllFeatures(clubId: string): Promise<DomainFeature[]> {
    try {
      const { data } = await apiClient.get(endpoints.domainRoleFeatures.allByClub, {
        params: { clubId },
      });

      const raw = toArray(data);
      const seen = new Set<string>();
      const result: DomainFeature[] = [];

      for (const item of raw) {
        if (!isRecord(item)) continue;

        // Format A: direct feature object  { id, name, description, ... }
        let feature = normalizeFeature(item);

        // Format B: role-feature assignment { roleId, featureId, feature: { id, name, ... } }
        if (!feature && isRecord(item.feature)) {
          feature = normalizeFeature(item.feature);
        }

        // Format C: flat assignment with separate featureId / featureName keys
        if (!feature) {
          const id = toStr(item.featureId);
          const name =
            toStr(item.featureName) ??
            toStr(item.name) ??
            toStr(item.displayName) ??
            id;
          if (id && name) {
            feature = { id, name, description: toStr(item.description) ?? null };
          }
        }

        if (feature && !seen.has(feature.id)) {
          seen.add(feature.id);
          result.push(feature);
        }
      }

      return result;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load features."));
    }
  },

  /**
   * Build a complete feature catalog by fetching features from every role
   * and merging unique entries. Used as a guaranteed fallback when the
   * dedicated catalog endpoint is unavailable or returns no data.
   */
  async aggregateFeaturesFromRoles(
    clubId: string,
    roleIds: string[],
  ): Promise<DomainFeature[]> {
    const sets = await Promise.all(
      roleIds.map((id) =>
        domainRolesService.getRoleFeatures(id, clubId).catch(() => [] as DomainFeature[]),
      ),
    );

    const seen = new Set<string>();
    const result: DomainFeature[] = [];

    for (const features of sets) {
      for (const f of features) {
        if (!seen.has(f.id)) {
          seen.add(f.id);
          result.push(f);
        }
      }
    }

    return result;
  },

  async getRoleFeatures(roleId: string, clubId: string): Promise<DomainFeature[]> {
    try {
      const path = endpoints.domainRoleFeatures.byRole.replace(":roleId", roleId);
      const { data } = await apiClient.get(path, { params: { clubId } });
      return toArray(data).map(normalizeFeature).filter((f): f is DomainFeature => f !== null);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load role features."));
    }
  },

  async setRoleFeatures(
    roleId: string,
    clubId: string,
    featureIds: string[],
  ): Promise<GenericMutationResponse> {
    try {
      const path = endpoints.domainRoleFeatures.setByRole.replace(":roleId", roleId);
      const { data } = await apiClient.put<GenericMutationResponse>(path, featureIds, {
        params: { clubId },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to update role features."));
    }
  },

  async assignFeature(
    roleId: string,
    featureId: string,
    clubId: string,
  ): Promise<GenericMutationResponse> {
    try {
      const path = endpoints.domainRoleFeatures.single
        .replace(":roleId", roleId)
        .replace(":featureId", featureId);
      const { data } = await apiClient.post<GenericMutationResponse>(path, null, {
        params: { clubId },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to assign feature."));
    }
  },

  async removeFeature(
    roleId: string,
    featureId: string,
    clubId: string,
  ): Promise<GenericMutationResponse> {
    try {
      const path = endpoints.domainRoleFeatures.single
        .replace(":roleId", roleId)
        .replace(":featureId", featureId);
      const { data } = await apiClient.delete<GenericMutationResponse>(path, {
        params: { clubId },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to remove feature."));
    }
  },
};
