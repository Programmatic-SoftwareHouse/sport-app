import type { FeatureKey } from "@/features/authorization/types";

const FEATURE_ALIASES: Record<string, FeatureKey[]> = {
  CLUB_MEMBERS_VIEW: ["CLUB_MEMBERS_VIEW", "CLUB_MEMBERS_LIST_VIEW", "CLUB_MEMBER_PROFILE_VIEW"],
  CLUB_MEMBERS_MANAGE: ["CLUB_MEMBERS_MANAGE", "CLUB_MEMBER_ROLES_MANAGE", "CLUB_MEMBERS_APPROVE_MANAGE"],
  CLUB_LOBBY_VIEW: ["CLUB_LOBBY_VIEW", "CLUB_LOBBY_MANAGE"],
  CLUB_CHATS_VIEW: ["CLUB_CHATS_VIEW", "CLUB_CHATS_USE", "CHATS_MANAGE"],
  POSTS_VIEW: ["POSTS_VIEW", "POSTS_CONTRIBUTE", "POSTS_MANAGE"],
  VIDEO_LIBRARY_VIEW: ["VIDEO_LIBRARY_VIEW", "VIDEO_COLLECTIONS_VIEW", "VEO_VIDEOS_VIEW"],
  VIDEO_ANALYZE_VIEW: ["VIDEO_ANALYZE_VIEW", "VIDEO_COLLECTIONS_VIEW", "VEO_VIDEOS_VIEW"],
  VIDEO_PREVIEW_VIEW: ["VIDEO_PREVIEW_VIEW", "VIDEO_COLLECTIONS_VIEW", "VEO_VIDEOS_VIEW"],
};

const expandFeatureKeys = (featureKey: FeatureKey): FeatureKey[] => {
  const aliases = FEATURE_ALIASES[featureKey];
  return aliases && aliases.length > 0 ? aliases : [featureKey];
};

export const can = (
  featuresSet: ReadonlySet<FeatureKey>,
  featureKey: FeatureKey,
  isSuperAdmin: boolean,
): boolean => {
  // Superadmin always has access regardless of club-level feature assignments.
  if (isSuperAdmin) return true;
  if (!featureKey) return false;
  return expandFeatureKeys(featureKey).some((key) => featuresSet.has(key));
};

export const hasAny = (
  featuresSet: ReadonlySet<FeatureKey>,
  featureKeys: FeatureKey[],
  isSuperAdmin: boolean,
): boolean => {
  // Superadmin always has access regardless of club-level feature assignments.
  if (isSuperAdmin) return true;
  return featureKeys.some((featureKey) => can(featuresSet, featureKey, false));
};

export const hasAll = (
  featuresSet: ReadonlySet<FeatureKey>,
  featureKeys: FeatureKey[],
  isSuperAdmin: boolean,
): boolean => {
  // Superadmin always has access regardless of club-level feature assignments.
  if (isSuperAdmin) return true;
  if (featureKeys.length === 0) return false;
  return featureKeys.every((featureKey) => can(featuresSet, featureKey, false));
};
