import { useSessionStore } from "@/app/store";
import { isSuperAdminToken } from "@/features/authorization/superadmin";
import type { EffectivePermissions, FeatureKey } from "@/features/authorization/types";
import { decodeJwtSub } from "@/lib/jwt";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type { ClubAssignmentTreeMeApiEnvelope } from "@/services/api/swagger-contract";

type UnknownRecord = Record<string, unknown>;

const FEATURE_LIST_KEYS = new Set([
  "featurekeys",
  "effectivefeaturekeys",
  "grantedfeaturekeys",
  "permissionkeys",
  "featureids",
  "features",
  "permissions",
  "effectivepermissions",
]);

/** Prefer machine codes (`key`, `featureKey`) before display `name` / UUID `id`. */
const FEATURE_ITEM_FIELD_ORDER = [
  "featureKey",
  "featurekey",
  "key",
  "code",
  "permission",
  "permissionkey",
  "featureId",
  "featureid",
  "id",
  "name",
] as const;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const toFeatureKey = (value: unknown): FeatureKey | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const tryExtractFeatureFromItem = (item: unknown): FeatureKey | null => {
  if (typeof item === "string") return toFeatureKey(item);
  if (!isRecord(item)) return null;

  for (const field of FEATURE_ITEM_FIELD_ORDER) {
    const value = item[field];
    const feature = toFeatureKey(value);
    if (feature) return feature;
  }

  if (isRecord(item.feature)) {
    return tryExtractFeatureFromItem(item.feature);
  }

  return null;
};

const collectFeatureKeys = (
  value: unknown,
  sink: Set<FeatureKey>,
  parentKey: string | null = null,
  depth = 0,
) => {
  if (depth > 8 || value == null) return;

  if (Array.isArray(value)) {
    if (parentKey && FEATURE_LIST_KEYS.has(parentKey)) {
      for (const item of value) {
        const feature = tryExtractFeatureFromItem(item);
        if (feature) sink.add(feature);
      }
      return;
    }

    for (const item of value) {
      collectFeatureKeys(item, sink, parentKey, depth + 1);
    }
    return;
  }

  if (!isRecord(value)) return;

  for (const [rawKey, rawEntry] of Object.entries(value)) {
    const key = rawKey.toLowerCase();
    if (FEATURE_LIST_KEYS.has(key) && Array.isArray(rawEntry)) {
      collectFeatureKeys(rawEntry, sink, key, depth + 1);
      continue;
    }

    if (FEATURE_ITEM_FIELD_ORDER.some((f) => f.toLowerCase() === key)) {
      const feature = toFeatureKey(rawEntry);
      if (feature) sink.add(feature);
    }

    collectFeatureKeys(rawEntry, sink, key, depth + 1);
  }
};

const STRING_ARRAY_FEATURE_ROOT_KEYS = new Set([
  "effectivefeaturekeys",
  "featurekeys",
  "grantedfeaturekeys",
  "permissionkeys",
  "effectivepermissions",
]);

const collectDeclaredStringFeatureArrays = (root: unknown, sink: Set<FeatureKey>) => {
  if (!isRecord(root)) return;
  for (const [rawKey, rawEntry] of Object.entries(root)) {
    const key = rawKey.toLowerCase();
    if (!STRING_ARRAY_FEATURE_ROOT_KEYS.has(key) || !Array.isArray(rawEntry)) continue;
    for (const item of rawEntry) {
      const fk = toFeatureKey(item);
      if (fk) sink.add(fk);
    }
  }
};

const responseRoots = (payload: unknown): unknown[] => {
  const roots: unknown[] = [payload];
  if (isRecord(payload) && "data" in payload && payload.data !== undefined) {
    roots.push(payload.data);
  }
  return roots;
};

const normalizeEffectiveFeatureKeys = (payload: unknown): FeatureKey[] => {
  const collected = new Set<FeatureKey>();
  for (const root of responseRoots(payload)) {
    collectDeclaredStringFeatureArrays(root, collected);
    collectFeatureKeys(root, collected);
  }
  return Array.from(collected);
};

type UserRoleAssignmentEnvelope = {
  data?: unknown;
};

const toArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (isRecord(value) && Array.isArray(value.data)) return value.data;
  if (isRecord(value) && Array.isArray(value.items)) return value.items;
  return [];
};

const extractCurrentUserRoleIds = (payload: unknown, clubId: string, currentUserId: string | null): string[] => {
  const roleIds = new Set<string>();

  for (const item of toArray(payload)) {
    if (!isRecord(item)) continue;

    const itemClubId = toFeatureKey(item.clubId);
    if (!itemClubId || itemClubId !== clubId) continue;

    const itemUserId = toFeatureKey(item.userId);
    if (currentUserId && itemUserId && itemUserId !== currentUserId) continue;
    if (currentUserId && !itemUserId) continue;

    const roleId = toFeatureKey(item.roleId);
    if (roleId) roleIds.add(roleId);
  }

  return Array.from(roleIds);
};

const fetchFeatureKeysFromRoleAssignments = async (
  clubId: string,
  currentUserId: string | null,
): Promise<FeatureKey[]> => {
  const { data } = await apiClient.get<UserRoleAssignmentEnvelope>("/user-role-assignments");
  const roleIds = extractCurrentUserRoleIds(data?.data, clubId, currentUserId);
  if (roleIds.length === 0) return [];

  const featureResponses = await Promise.allSettled(
    roleIds.map(async (roleId) => {
      const path = endpoints.domainRoleFeatures.byRole.replace(":roleId", roleId);
      const { data: roleFeatures } = await apiClient.get(path, { params: { clubId } });
      return normalizeEffectiveFeatureKeys(roleFeatures);
    }),
  );

  const collected = new Set<FeatureKey>();
  for (const result of featureResponses) {
    if (result.status !== "fulfilled") continue;
    for (const key of result.value) collected.add(key);
  }

  return Array.from(collected);
};

export const authorizationService = {
  async getEffectivePermissions(clubId: string): Promise<EffectivePermissions> {
    const path = endpoints.userAssignments.clubAssignmentTreeMe.replace(":clubId", clubId);
    const { data } = await apiClient.get<ClubAssignmentTreeMeApiEnvelope>(path);

    const token = useSessionStore.getState().token ?? localStorage.getItem("sports_token");
    const fromAssignmentTree = normalizeEffectiveFeatureKeys(data);
    const fallbackFeatures =
      fromAssignmentTree.length > 0
        ? []
        : await fetchFeatureKeysFromRoleAssignments(clubId, decodeJwtSub(token));
    const featureKeys = fromAssignmentTree.length > 0 ? fromAssignmentTree : fallbackFeatures;

    return {
      clubId,
      featureKeys,
      isSuperAdmin: isSuperAdminToken(token),
      fetchedAt: new Date().toISOString(),
    };
  },
};
