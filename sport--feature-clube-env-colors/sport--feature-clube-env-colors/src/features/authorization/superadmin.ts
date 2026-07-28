type UnknownRecord = Record<string, unknown>;

const SUPER_ADMIN_ROLE = "superadmin";

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const decodeJwtPayload = (token: string | null): UnknownRecord | null => {
  if (!token) return null;
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = atob(padded);
    const parsed = JSON.parse(decoded);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const normalizeRoleName = (value: string) => value.toLowerCase().replace(/\s+/g, "");

export const isSuperAdminRole = (role: string) => normalizeRoleName(role) === SUPER_ADMIN_ROLE;

export const isSuperAdminFromRoles = (roles: unknown): boolean => {
  if (!Array.isArray(roles)) return false;
  return roles.some((role) => typeof role === "string" && isSuperAdminRole(role));
};

export const isSuperAdminToken = (token: string | null): boolean => {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;

  const roleClaim = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
  const tokenRoles = [
    ...(typeof roleClaim === "string" ? [roleClaim] : []),
    ...(Array.isArray(roleClaim) ? roleClaim.filter((item): item is string => typeof item === "string") : []),
    ...(typeof payload.role === "string" ? [payload.role] : []),
    ...(Array.isArray(payload.roles) ? payload.roles.filter((item): item is string => typeof item === "string") : []),
  ];

  return isSuperAdminFromRoles(tokenRoles);
};
