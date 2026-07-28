export type FeatureKey = string;

export type EffectivePermissions = {
  clubId: string;
  featureKeys: FeatureKey[];
  isSuperAdmin: boolean;
  fetchedAt: string;
};
