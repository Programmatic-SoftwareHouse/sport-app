import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/app/store";
import { authorizationService } from "@/features/authorization/authorization.service";
import { can as canFeature, hasAll as hasAllFeatures, hasAny as hasAnyFeatures } from "@/features/authorization/permission-utils";
import { isSuperAdminToken } from "@/features/authorization/superadmin";
import type { FeatureKey } from "@/features/authorization/types";

const EMPTY_FEATURE_KEYS: FeatureKey[] = [];

export const useAuthorization = () => {
  const token = useSessionStore((state) => state.token);
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const tokenIsSuperAdmin = useMemo(() => isSuperAdminToken(token), [token]);

  const permissionsQuery = useQuery({
    queryKey: ["authorization", "effective", selectedClubId],
    queryFn: () => authorizationService.getEffectivePermissions(selectedClubId!),
    enabled: Boolean(token && selectedClubId),
  });

  const featureKeys = permissionsQuery.data?.featureKeys ?? EMPTY_FEATURE_KEYS;
  const featuresSet = useMemo(() => new Set(featureKeys), [featureKeys]);

  // Superadmin takes precedence even while permissions are still loading or unavailable.
  const isSuperAdmin = permissionsQuery.data?.isSuperAdmin ?? tokenIsSuperAdmin;

  return {
    featureKeys,
    isSuperAdmin,
    can: (featureKey: FeatureKey) => canFeature(featuresSet, featureKey, isSuperAdmin),
    hasAny: (featureKeysToCheck: FeatureKey[]) => hasAnyFeatures(featuresSet, featureKeysToCheck, isSuperAdmin),
    hasAll: (featureKeysToCheck: FeatureKey[]) => hasAllFeatures(featuresSet, featureKeysToCheck, isSuperAdmin),
    isLoading: permissionsQuery.isLoading,
    isFetching: permissionsQuery.isFetching,
    isError: permissionsQuery.isError,
    error: permissionsQuery.error,
  };
};
