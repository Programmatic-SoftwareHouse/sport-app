import { describe, expect, it } from "vitest";
import { can, hasAll, hasAny } from "@/features/authorization/permission-utils";

describe("permission-utils", () => {
  const features = new Set(["DOMAIN_ROLES_MANAGE", "PAYMENTS_VIEW"]);

  it("checks a single feature with can", () => {
    expect(can(features, "DOMAIN_ROLES_MANAGE", false)).toBe(true);
    expect(can(features, "UNKNOWN_FEATURE", false)).toBe(false);
  });

  it("checks any feature with hasAny", () => {
    expect(hasAny(features, ["UNKNOWN_FEATURE", "PAYMENTS_VIEW"], false)).toBe(true);
    expect(hasAny(features, ["UNKNOWN_FEATURE", "OTHER"], false)).toBe(false);
  });

  it("checks all features with hasAll", () => {
    expect(hasAll(features, ["DOMAIN_ROLES_MANAGE", "PAYMENTS_VIEW"], false)).toBe(true);
    expect(hasAll(features, ["DOMAIN_ROLES_MANAGE", "OTHER"], false)).toBe(false);
    expect(hasAll(features, [], false)).toBe(false);
  });

  it("always grants access when superadmin is true", () => {
    const empty = new Set<string>();
    expect(can(empty, "ANY_FEATURE", true)).toBe(true);
    expect(hasAny(empty, ["A", "B"], true)).toBe(true);
    expect(hasAll(empty, ["A", "B"], true)).toBe(true);
  });
});
