import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ClubSportOnboardingModal } from "@/components/layout/club-sport-onboarding-modal";
import { TenantEnvBootstrap } from "@/components/layout/tenant-env-bootstrap";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { PageLoader } from "@/components/ui/page-loader";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNavbar } from "@/components/layout/top-navbar";
import { useSessionStore } from "@/app/store";
import { clubsService } from "@/services/clubs.service";

export const AppLayout = () => {
  const location = useLocation();
  const token = useSessionStore((state) => state.token);
  const sidebarOpen = useSessionStore((state) => state.sidebarOpen);
  const setSidebarOpen = useSessionStore((state) => state.setSidebarOpen);
  const isJoinClubRoute = location.pathname === "/clubs/join";
  const clubsQuery = useQuery({
    queryKey: ["clubs", "list"],
    queryFn: clubsService.getClubs,
    enabled: Boolean(token) && !isJoinClubRoute,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        return false;
      }
      return failureCount < 2;
    },
  });
  const clubsAccessForbidden =
    axios.isAxiosError(clubsQuery.error) && clubsQuery.error.response?.status === 403;

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (clubsAccessForbidden && !isJoinClubRoute) {
    return <Navigate to="/clubs/join" replace />;
  }
  if (clubsQuery.isLoading && !isJoinClubRoute) {
    return <PageLoader label="Checking club access..." />;
  }
  if (!clubsQuery.isError) {
    const clubsCount = clubsQuery.data?.data.length ?? 0;
    if (clubsCount === 0 && !isJoinClubRoute) {
      return <Navigate to="/clubs/join" replace />;
    }
    if (clubsCount > 0 && isJoinClubRoute) {
      return <Navigate to="/" replace />;
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="flex min-h-screen">
        <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
          <Sidebar />
        </div>
        <MobileMenu open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-h-screen flex-1 flex-col">
          <TopNavbar onOpenMobileMenu={() => setSidebarOpen(true)} />
          <main className="container-page py-6">
            <Breadcrumbs />
            <Outlet />
          </main>
        </div>
      </div>
      <TenantEnvBootstrap />
      <ClubSportOnboardingModal />
    </div>
  );
};
