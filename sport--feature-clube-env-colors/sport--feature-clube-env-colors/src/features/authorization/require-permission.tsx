import type { ReactNode } from "react";
import { useSessionStore } from "@/app/store";
import { PageLoader } from "@/components/ui/page-loader";
import { useAuthorization } from "@/features/authorization/use-authorization";

type RequirePermissionProps = {
  feature: string | string[];
  mode?: "all" | "any";
  fallback?: ReactNode;
  children: ReactNode;
};

const defaultForbiddenFallback = (
  <div className="rounded-xl border border-[#e5e9f4] bg-white p-6">
    <h2 className="text-lg font-semibold text-[var(--color-tertiary)]">403 - Access denied</h2>
    <p className="mt-1 text-sm text-[#6b7897]">
      You do not have permission to access this page in the current club.
    </p>
  </div>
);

export const RequirePermission = ({
  feature,
  mode = "all",
  fallback = defaultForbiddenFallback,
  children,
}: RequirePermissionProps) => {
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const { isLoading, isFetching, isSuperAdmin, hasAny, hasAll } = useAuthorization();

  // Preserve existing no-club behavior on pages that already handle club selection explicitly.
  if (!selectedClubId) {
    return <>{children}</>;
  }

  if (isLoading || isFetching) {
    return <PageLoader label="Checking access..." />;
  }

  // Superadmin always bypasses feature checks at route level.
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  const featureKeys = Array.isArray(feature) ? feature : [feature];
  const isAuthorized = mode === "any" ? hasAny(featureKeys) : hasAll(featureKeys);
  return isAuthorized ? <>{children}</> : <>{fallback}</>;
};
