import { useQuery } from "@tanstack/react-query";
import { Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { PlayerTestingPerformanceDetails } from "@/components/reports/player-testing-performance";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { normalizeRoleName, isSuperAdminFromRoles } from "@/features/authorization/superadmin";
import { usePageTitle } from "@/hooks/use-page-title";
import { profileService } from "@/services/profile.service";
import { reportsService } from "@/services/reports.service";

const toDisplayValue = (value: string | null | undefined) => value?.trim() || "—";

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }
  return name.slice(0, 2).toUpperCase() || "U";
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="space-y-1">
    <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8a99bb]">{label}</p>
    <p className="text-sm font-medium text-[#2d3a58]">{value}</p>
  </div>
);

const SectionCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Card>
    <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
      {title}
    </h3>
    <div className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">{children}</div>
  </Card>
);

export const ProfilePage = () => {
  usePageTitle("Profile");
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });
  const profileReportsQuery = useQuery({
    queryKey: ["profile", "reports", selectedClubId],
    queryFn: () => reportsService.getClubReports(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  if (profileQuery.isLoading) return <PageLoader label="Loading profile..." />;
  if (profileQuery.isError || !profileQuery.data?.data)
    return <EmptyState title="Unable to load profile" description="Please refresh the page and try again." />;

  const profile = profileQuery.data.data;
  const initials = getInitials(profile.userName);
  const isAdminView =
    isSuperAdminFromRoles(profile.roles) ||
    profile.roles.some((role) => normalizeRoleName(role).includes("admin"));
  const playerTestingReports = (profileReportsQuery.data ?? []).filter(
    (report) => report.reportType === "player_testing_performance_tracking",
  );

  return (
    <div className="space-y-5">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-8 text-white">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white/15 text-2xl font-bold text-white ring-2 ring-white/20">
              {initials}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{profile.userName}</h2>
              <div className="mt-1.5 flex items-center gap-2 text-sm text-[#8aabcf]">
                <Mail size={13} />
                {profile.email}
              </div>
              {profile.phoneNumber ? (
                <div className="mt-1 flex items-center gap-2 text-sm text-[#8aabcf]">
                  <Phone size={13} />
                  {profile.phoneNumber}
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <img src="/logo_white.svg" alt="" aria-hidden className="h-10 w-auto opacity-40" />
            <Link to="/profile/edit">
              <Button className="bg-white text-[var(--color-tertiary)] hover:bg-white/90">Edit profile</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Personal information */}
      <SectionCard title="Personal information">
        <InfoRow label="First name" value={toDisplayValue(profile.firstName)} />
        <InfoRow label="Last name" value={toDisplayValue(profile.lastName)} />
        <InfoRow label="Gender" value={toDisplayValue(profile.gender)} />
        <InfoRow label="Nationality" value={toDisplayValue(profile.nationality)} />
        <InfoRow
          label="Birth date"
          value={profile.birthDate ? new Date(profile.birthDate).toLocaleDateString() : "—"}
        />
        <InfoRow label="Company" value={toDisplayValue(profile.companyName)} />
      </SectionCard>

      {/* Contact information */}
      <SectionCard title="Contact information">
        <InfoRow label="Phone number" value={toDisplayValue(profile.phoneNumber)} />
        <InfoRow label="Cell phone" value={toDisplayValue(profile.cellPhoneNumber)} />
        <InfoRow label="Secondary cell" value={toDisplayValue(profile.cellPhoneNumber2)} />
        <InfoRow label="Emergency contact" value={toDisplayValue(profile.emergencyContactNumber)} />
      </SectionCard>

      {/* Address */}
      <SectionCard title="Address">
        <InfoRow label="Street" value={toDisplayValue(profile.streetAddress)} />
        <InfoRow label="City" value={toDisplayValue(profile.city)} />
        <InfoRow label="State / Region" value={toDisplayValue(profile.stateOrRegion)} />
        <InfoRow label="Zip code" value={toDisplayValue(profile.zipCode)} />
        <InfoRow label="Country" value={toDisplayValue(profile.country)} />
      </SectionCard>

      {selectedClubId ? (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">Player Testing Reports</h3>
          {profileReportsQuery.isLoading ? <PageLoader label="Loading player report data..." /> : null}
          {!profileReportsQuery.isLoading && playerTestingReports.length === 0 ? (
            <Card>
              <p className="text-sm text-[#7d8ba9]">No player testing reports available for this club yet.</p>
            </Card>
          ) : null}
          {playerTestingReports.map((report) => (
            <PlayerTestingPerformanceDetails
              key={report.id}
              report={report}
              memberId={profile.id}
              isAdminView={isAdminView}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};
