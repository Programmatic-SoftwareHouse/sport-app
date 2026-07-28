import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { AuthLayout } from "@/components/layout/auth-layout";
import { RequirePermission } from "@/features/authorization/require-permission";
import { CalendarPage } from "@/pages/calendar-page";
import { ChatsPage } from "@/pages/chats-page";
import { ClubDetailsPage } from "@/pages/club-details-page";
import { CreateClubWizardPage } from "@/pages/create-club-wizard-page";
import { EditClubWizardPage } from "@/pages/edit-club-wizard-page";
import { AddSportWizardPage } from "@/pages/add-sport-wizard-page";
import { WizardLayout } from "@/components/layout/wizard-layout";
import { ClubMembersPage } from "@/pages/club-members-page";
import { ClubLobbyPage } from "@/pages/club-lobby-page";
import { ClubLobbyFormPage } from "@/pages/club-lobby-form-page";
import { ClubLobbyFormSubmitPage } from "@/pages/club-lobby-form-submit-page";
import { ClubLobbyFormSubmissionsPage } from "@/pages/club-lobby-form-submissions-page";
import { ClubLobbyFormSubmissionDetailPage } from "@/pages/club-lobby-form-submission-detail-page";
import { ClubRolesPage } from "@/pages/club-roles-page";
import { ClubsPage } from "@/pages/clubs-page";
import { ContactInviteRegisterPage } from "@/pages/contact-invite-register-page";
import { ContactsPage } from "@/pages/contacts-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { GroupsPage } from "@/pages/groups-page";
import { LoginPage } from "@/pages/login-page";
import { MatchesPage } from "@/pages/matches-page";
import { MatchViewPage } from "@/pages/match-view-page";
import { MatchStatsEditPage } from "@/pages/match-stats-edit-page";
import { PaymentsPage } from "@/pages/payments-page";
import { ReportDetailsPage } from "@/pages/report-details-page";
import { ReportEditPage } from "@/pages/report-edit-page";
import { ReportsPage } from "@/pages/reports-page";
import { ResourcesPage } from "@/pages/resources-page";
import { ResourceTypesPage } from "@/pages/resource-types-page";
import { ReservationsPage } from "@/pages/reservations-page";
import { TeamsPage } from "@/pages/teams-page";
import { InvitePage } from "@/pages/invite-page";
import { JoinClubPage } from "@/pages/join-club-page";
import { NotFoundPage } from "@/pages/not-found-page";
import { PostViewPage } from "@/pages/post-view-page";
import { PostsPage } from "@/pages/posts-page";
import { ProfileEditPage } from "@/pages/profile-edit-page";
import { ProfilePage } from "@/pages/profile-page";
import { RegisterPage } from "@/pages/register-page";
import { SettingsPage } from "@/pages/settings-page";
import TrainingLibraryPage from "@/pages/training-library";
import { TournamentsPage } from "@/pages/tournaments-page";
import { UIKitPage } from "@/pages/ui-kit-page";
import VideoAnalyzePage from "@/pages/video-analyze";
import VideoAnalyzeStonePage from "@/pages/video-analyze-stone";
import VideoPreviewPage from "@/pages/video-preview";
import VideosLibraryPage from "@/pages/videos-library";

export const appRouter = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/join/contact", element: <ContactInviteRegisterPage /> },
      { path: "/register/contact", element: <ContactInviteRegisterPage /> },
    ],
  },
  {
    path: "/public/clubs/:clubId/lobby/forms/:formId",
    element: <ClubLobbyFormSubmitPage />,
  },
  {
    path: "/invite",
    element: <InvitePage />,
  },
  {
    element: <WizardLayout />,
    children: [
      { path: "/clubs/new",                    element: <CreateClubWizardPage /> },
      { path: "/clubs/:clubId/edit",           element: <EditClubWizardPage /> },
      { path: "/clubs/:clubId/sports/new",     element: <AddSportWizardPage /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/clubs", element: <ClubsPage /> },
      { path: "/clubs/join", element: <JoinClubPage /> },
      {
        path: "/clubs/members",
        element: (
          <RequirePermission mode="any" feature={["CLUB_MEMBERS_VIEW", "CLUB_MEMBERS_MANAGE"]}>
            <ClubMembersPage />
          </RequirePermission>
        ),
      },
      {
        path: "/clubs/lobby",
        element: (
          <RequirePermission mode="any" feature={["CLUB_LOBBY_VIEW", "CLUB_LOBBY_MANAGE"]}>
            <ClubLobbyPage />
          </RequirePermission>
        ),
      },
      {
        path: "/clubs/lobby/forms/new",
        element: (
          <RequirePermission feature="CLUB_LOBBY_MANAGE">
            <ClubLobbyFormPage />
          </RequirePermission>
        ),
      },
      {
        path: "/clubs/lobby/forms/:formId/edit",
        element: (
          <RequirePermission feature="CLUB_LOBBY_MANAGE">
            <ClubLobbyFormPage />
          </RequirePermission>
        ),
      },
      {
        path: "/clubs/lobby/forms/:formId/submissions",
        element: (
          <RequirePermission mode="any" feature={["CLUB_LOBBY_VIEW", "CLUB_LOBBY_MANAGE"]}>
            <ClubLobbyFormSubmissionsPage />
          </RequirePermission>
        ),
      },
      {
        path: "/clubs/lobby/forms/:formId/submissions/:submissionId",
        element: (
          <RequirePermission mode="any" feature={["CLUB_LOBBY_VIEW", "CLUB_LOBBY_MANAGE"]}>
            <ClubLobbyFormSubmissionDetailPage />
          </RequirePermission>
        ),
      },
      {
        path: "/clubs/roles",
        element: (
          <RequirePermission feature="DOMAIN_ROLES_MANAGE">
            <ClubRolesPage />
          </RequirePermission>
        ),
      },
      { path: "/clubs/:clubId", element: <ClubDetailsPage /> },
      {
        path: "/tournaments",
        element: (
          <RequirePermission mode="any" feature={["TOURNAMENTS_VIEW", "TOURNAMENTS_MANAGE"]}>
            <TournamentsPage />
          </RequirePermission>
        ),
      },
      {
        path: "/matches",
        element: (
          <RequirePermission mode="any" feature={["MATCHES_VIEW", "MATCHES_MANAGE"]}>
            <MatchesPage />
          </RequirePermission>
        ),
      },
      {
        path: "/matches/:matchId",
        element: (
          <RequirePermission mode="any" feature={["MATCHES_VIEW", "MATCHES_MANAGE"]}>
            <MatchViewPage />
          </RequirePermission>
        ),
      },
      {
        path: "/matches/:matchId/stats/edit",
        element: (
          <RequirePermission feature="MATCHES_MANAGE">
            <MatchStatsEditPage />
          </RequirePermission>
        ),
      },
      { path: "/teams", element: <TeamsPage /> },
      {
        path: "/resources",
        element: (
          <RequirePermission mode="any" feature={["RESOURCES_VIEW", "RESOURCES_MANAGE"]}>
            <ResourcesPage />
          </RequirePermission>
        ),
      },
      {
        path: "/resources/resource-types",
        element: (
          <RequirePermission mode="any" feature={["RESOURCES_VIEW", "RESOURCES_MANAGE"]}>
            <ResourceTypesPage />
          </RequirePermission>
        ),
      },
      {
        path: "/resources/reservations",
        element: (
          <RequirePermission mode="any" feature={["RESOURCES_VIEW", "RESOURCES_MANAGE"]}>
            <ReservationsPage />
          </RequirePermission>
        ),
      },
      {
        path: "/posts",
        element: (
          <RequirePermission mode="any" feature={["POSTS_VIEW", "POSTS_CONTRIBUTE", "POSTS_MANAGE"]}>
            <PostsPage />
          </RequirePermission>
        ),
      },
      { path: "/posts/:postId", element: <PostViewPage /> },
      {
        path: "/calendar",
        element: (
          <RequirePermission mode="any" feature={["CALENDAR_VIEW", "CALENDAR_MANAGE"]}>
            <CalendarPage />
          </RequirePermission>
        ),
      },
      {
        path: "/groups",
        element: (
          <RequirePermission mode="any" feature={["GROUPS_VIEW", "GROUPS_MANAGE"]}>
            <GroupsPage />
          </RequirePermission>
        ),
      },
      { path: "/reports", element: <ReportsPage /> },
      { path: "/reports/:reportId", element: <ReportDetailsPage /> },
      { path: "/reports/:reportId/edit", element: <ReportEditPage /> },
      {
        path: "/chats",
        element: (
          <RequirePermission mode="any" feature={["CLUB_CHATS_VIEW", "CLUB_CHATS_USE", "CHATS_MANAGE"]}>
            <ChatsPage />
          </RequirePermission>
        ),
      },
      {
        path: "/contacts",
        element: (
          <RequirePermission feature="CLUB_CONTACTS_MANAGE">
            <ContactsPage />
          </RequirePermission>
        ),
      },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/profile/edit", element: <ProfileEditPage /> },
      {
        path: "/payments",
        element: (
          <RequirePermission feature={["PAYMENTS_MANAGE", "PAYMENTS_VIEW"]} mode="any">
            {/* TODO(RBAC): tighten this once payments tab-level capabilities are separated. */}
            <PaymentsPage />
          </RequirePermission>
        ),
      },
      {
        path: "/settings",
        element: (
          <RequirePermission mode="any" feature={["CLUB_SETTINGS_VIEW", "CLUB_SETTINGS_MANAGE"]}>
            <SettingsPage />
          </RequirePermission>
        ),
      },
      {
        path: "/development/training-library",
        element: (
          <RequirePermission mode="any" feature={["TRAINING_VIEW", "TRAINING_MANAGE"]}>
            <TrainingLibraryPage />
          </RequirePermission>
        ),
      },
      {
        path: "/development/videos",
        element: (
          <RequirePermission
            mode="any"
            feature={[
              "VIDEO_LIBRARY_VIEW",
              "VIDEO_LIBRARY_MANAGE",
              "VIDEO_COLLECTIONS_VIEW",
              "VIDEO_COLLECTIONS_MANAGE",
              "VEO_VIDEOS_VIEW",
              "VEO_VIDEOS_MANAGE",
            ]}
          >
            <VideosLibraryPage />
          </RequirePermission>
        ),
      },
      { path: "/video-analyze", element: <VideoAnalyzePage /> },
      { path: "/video-analyze-stone", element: <VideoAnalyzeStonePage /> },
      { path: "/video-preview/:id", element: <VideoPreviewPage /> },
      { path: "/ui-kit", element: <UIKitPage /> },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
