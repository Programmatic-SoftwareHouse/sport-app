import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { RequirePermission } from "@/features/authorization/require-permission";
import { appRouter } from "@/routes/router";

type RouterRoute = {
  path?: string;
  element?: unknown;
  children?: RouterRoute[];
};

const flattenRoutes = (routes: RouterRoute[]): RouterRoute[] =>
  routes.flatMap((route) => [route, ...(route.children ? flattenRoutes(route.children) : [])]);

const findAppRoute = (path: string) => {
  return flattenRoutes(appRouter.routes as RouterRoute[]).find((route) => route.path === path);
};

describe("router RBAC smoke", () => {
  it("wraps critical routes with RequirePermission", () => {
    const membersRoute = findAppRoute("/clubs/members");
    const lobbyRoute = findAppRoute("/clubs/lobby");
    const rolesRoute = findAppRoute("/clubs/roles");
    const paymentsRoute = findAppRoute("/payments");
    const settingsRoute = findAppRoute("/settings");

    for (const route of [membersRoute, lobbyRoute, rolesRoute, paymentsRoute, settingsRoute]) {
      expect(route).toBeDefined();
      expect(isValidElement(route?.element)).toBe(true);
      expect((route!.element as React.ReactElement).type).toBe(RequirePermission);
    }
  });

  it("keeps expected permission keys on guarded routes", () => {
    const membersRoute = findAppRoute("/clubs/members")!;
    const lobbyRoute = findAppRoute("/clubs/lobby")!;
    const rolesRoute = findAppRoute("/clubs/roles")!;
    const paymentsRoute = findAppRoute("/payments")!;
    const settingsRoute = findAppRoute("/settings")!;

    const membersElement = membersRoute.element as React.ReactElement<{ feature: string[]; mode: string }>;
    const lobbyElement = lobbyRoute.element as React.ReactElement<{ feature: string[]; mode: string }>;
    const rolesElement = rolesRoute.element as React.ReactElement<{ feature: string }>;
    const paymentsElement = paymentsRoute.element as React.ReactElement<{ feature: string[]; mode: string }>;
    const settingsElement = settingsRoute.element as React.ReactElement<{ feature: string[]; mode: string }>;

    expect(membersElement.props.feature).toEqual(["CLUB_MEMBERS_VIEW", "CLUB_MEMBERS_MANAGE"]);
    expect(membersElement.props.mode).toBe("any");
    expect(lobbyElement.props.feature).toEqual(["CLUB_LOBBY_VIEW", "CLUB_LOBBY_MANAGE"]);
    expect(lobbyElement.props.mode).toBe("any");
    expect(rolesElement.props.feature).toBe("DOMAIN_ROLES_MANAGE");
    expect(paymentsElement.props.feature).toEqual(["PAYMENTS_MANAGE", "PAYMENTS_VIEW"]);
    expect(paymentsElement.props.mode).toBe("any");
    expect(settingsElement.props.feature).toEqual(["CLUB_SETTINGS_VIEW", "CLUB_SETTINGS_MANAGE"]);
    expect(settingsElement.props.mode).toBe("any");
  });
});
