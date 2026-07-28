import { describe, expect, it } from "vitest";
import { isSuperAdminFromRoles, isSuperAdminToken } from "@/features/authorization/superadmin";

const buildToken = (payload: Record<string, unknown>) => {
  const encodedPayload = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${encodedPayload}.signature`;
};

describe("superadmin helpers", () => {
  it("detects superadmin from role arrays", () => {
    expect(isSuperAdminFromRoles(["Member", "Super Admin"])).toBe(true);
    expect(isSuperAdminFromRoles(["member", "coach"])).toBe(false);
  });

  it("detects superadmin from token claims", () => {
    const roleClaimToken = buildToken({
      "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "SuperAdmin",
    });
    const rolesArrayToken = buildToken({ roles: ["Coach", "super admin"] });
    const roleFieldToken = buildToken({ role: "superadmin" });
    const normalUserToken = buildToken({ roles: ["coach"] });

    expect(isSuperAdminToken(roleClaimToken)).toBe(true);
    expect(isSuperAdminToken(rolesArrayToken)).toBe(true);
    expect(isSuperAdminToken(roleFieldToken)).toBe(true);
    expect(isSuperAdminToken(normalUserToken)).toBe(false);
  });

  it("returns false for invalid token payloads", () => {
    expect(isSuperAdminToken(null)).toBe(false);
    expect(isSuperAdminToken("invalid.token.value")).toBe(false);
  });
});
