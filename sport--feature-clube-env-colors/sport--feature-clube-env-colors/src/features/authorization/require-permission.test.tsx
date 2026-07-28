import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore } from "@/app/store";
import { RequirePermission } from "@/features/authorization/require-permission";
import { useAuthorization } from "@/features/authorization/use-authorization";

vi.mock("@/features/authorization/use-authorization", () => ({
  useAuthorization: vi.fn(),
}));

const mockedUseAuthorization = vi.mocked(useAuthorization);

describe("RequirePermission", () => {
  const defaultAuthorization = {
    featureKeys: [],
    isSuperAdmin: false,
    can: vi.fn().mockReturnValue(false),
    hasAny: vi.fn().mockReturnValue(false),
    hasAll: vi.fn().mockReturnValue(false),
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
  };

  beforeEach(() => {
    useSessionStore.setState({ selectedClubId: "club-1" });
    mockedUseAuthorization.mockReturnValue(defaultAuthorization);
  });

  afterEach(() => {
    cleanup();
    mockedUseAuthorization.mockReset();
  });

  it("renders loading state while permissions are loading", () => {
    mockedUseAuthorization.mockReturnValue({
      ...defaultAuthorization,
      isLoading: true,
    });

    render(
      <RequirePermission feature="DOMAIN_ROLES_MANAGE">
        <div>Allowed content</div>
      </RequirePermission>,
    );

    expect(screen.getByText("Checking access...")).toBeInTheDocument();
  });

  it("always renders children for superadmin users", () => {
    mockedUseAuthorization.mockReturnValue({
      ...defaultAuthorization,
      isSuperAdmin: true,
      hasAll: vi.fn().mockReturnValue(false),
    });

    render(
      <RequirePermission feature="DOMAIN_ROLES_MANAGE">
        <div>Allowed content</div>
      </RequirePermission>,
    );

    expect(screen.getByText("Allowed content")).toBeInTheDocument();
  });

  it("renders fallback when unauthorized", () => {
    render(
      <RequirePermission feature="DOMAIN_ROLES_MANAGE">
        <div>Allowed content</div>
      </RequirePermission>,
    );

    expect(screen.getByText("403 - Access denied")).toBeInTheDocument();
  });

  it("supports any-mode checks with multiple features", () => {
    mockedUseAuthorization.mockReturnValue({
      ...defaultAuthorization,
      hasAny: vi.fn().mockReturnValue(true),
    });

    render(
      <RequirePermission feature={["PAYMENTS_VIEW", "PAYMENTS_MANAGE"]} mode="any">
        <div>Allowed content</div>
      </RequirePermission>,
    );

    expect(screen.getByText("Allowed content")).toBeInTheDocument();
  });

  it("preserves page behavior when no club is selected", () => {
    useSessionStore.setState({ selectedClubId: null });

    render(
      <RequirePermission feature="DOMAIN_ROLES_MANAGE">
        <div>Allowed content</div>
      </RequirePermission>,
    );

    expect(screen.getByText("Allowed content")).toBeInTheDocument();
  });
});
