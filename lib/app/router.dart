import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/shell.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/features/auth/pages/login_page.dart';
import 'package:nadina/features/auth/pages/register_page.dart';
import 'package:nadina/features/auth/pages/splash_page.dart';
import 'package:nadina/features/calendar/pages/calendar_page.dart';
import 'package:nadina/features/calendar/pages/event_detail_page.dart';
import 'package:nadina/features/chats/pages/chats_page.dart';
import 'package:nadina/features/clubs/pages/clubs_page.dart';
import 'package:nadina/features/clubs/pages/club_members_page.dart';
import 'package:nadina/features/clubs/pages/club_roles_page.dart';
import 'package:nadina/features/clubs/pages/club_lobby_page.dart';
import 'package:nadina/features/clubs/pages/club_lobby_form_page.dart';
import 'package:nadina/features/contacts/pages/contacts_page.dart';
import 'package:nadina/features/dashboard/pages/dashboard_page.dart';
import 'package:nadina/features/groups/pages/groups_page.dart';
import 'package:nadina/features/matches/pages/match_view_page.dart';
import 'package:nadina/features/matches/pages/matches_page.dart';
import 'package:nadina/features/payments/pages/payments_page.dart';
import 'package:nadina/features/posts/pages/posts_page.dart';
import 'package:nadina/features/profile/pages/profile_edit_page.dart';
import 'package:nadina/features/profile/pages/profile_page.dart';
import 'package:nadina/features/resources/pages/resources_page.dart';
import 'package:nadina/features/settings/pages/settings_page.dart';
import 'package:nadina/features/teams/pages/teams_page.dart';
import 'package:nadina/features/tournaments/pages/tournaments_page.dart';
import 'package:nadina/features/training/pages/training_library_page.dart';
import 'package:nadina/features/training/pages/training_detail_page.dart';
import 'package:nadina/features/training/pages/training_editor_page.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final session = ref.watch(sessionProvider);

  return GoRouter(
    initialLocation: '/splash',
    redirect: (context, state) {
      final isAuthenticated = session.isAuthenticated;
      final isSplash = state.matchedLocation == '/splash';
      final isAuthRoute = state.matchedLocation == '/login' ||
          state.matchedLocation == '/register';

      if (isSplash) return null;
      if (!isAuthenticated && !isAuthRoute) return '/login';
      if (isAuthenticated && isAuthRoute) return '/';
      return null;
    },
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashPage(),
      ),
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginPage(),
      ),
      GoRoute(
        path: '/register',
        builder: (context, state) => const RegisterPage(),
      ),
      ShellRoute(
        builder: (context, state, child) => AppShell(
          location: state.matchedLocation,
          child: child,
        ),
        routes: [
          GoRoute(
            path: '/',
            builder: (context, state) => const DashboardPage(),
          ),
          GoRoute(
            path: '/matches',
            builder: (context, state) => const MatchesPage(),
            routes: [
              GoRoute(
                path: ':id',
                builder: (context, state) => MatchViewPage(
                  matchId: state.pathParameters['id']!,
                ),
              ),
            ],
          ),
          GoRoute(
            path: '/calendar',
            builder: (context, state) => const CalendarPage(),
            routes: [
              GoRoute(
                path: 'event',
                builder: (context, state) => EventDetailPage(
                  event: state.extra as Map,
                ),
              ),
            ],
          ),
          GoRoute(
            path: '/chats',
            builder: (context, state) => const ChatsPage(),
          ),
          GoRoute(
            path: '/profile',
            builder: (context, state) => const ProfilePage(),
          ),
          GoRoute(
            path: '/profile/edit',
            builder: (context, state) => const ProfileEditPage(),
          ),
          GoRoute(
            path: '/clubs',
            builder: (context, state) => const ClubsPage(),
          ),
          GoRoute(
            path: '/members',
            builder: (context, state) => const ClubMembersPage(),
          ),
          GoRoute(
            path: '/roles',
            builder: (context, state) => const ClubRolesPage(),
          ),
          GoRoute(
            path: '/lobby',
            builder: (context, state) => const ClubLobbyPage(),
            routes: [
              GoRoute(
                path: 'forms/new',
                builder: (context, state) => const ClubLobbyFormPage(),
              ),
              GoRoute(
                path: 'forms/:formId/edit',
                builder: (context, state) => ClubLobbyFormPage(
                  formId: state.pathParameters['formId'],
                ),
              ),
            ],
          ),
          GoRoute(
            path: '/tournaments',
            builder: (context, state) => const TournamentsPage(),
          ),
          GoRoute(
            path: '/teams',
            builder: (context, state) => const TeamsPage(),
          ),
          GoRoute(
            path: '/posts',
            builder: (context, state) => const PostsPage(),
          ),
          GoRoute(
            path: '/groups',
            builder: (context, state) => const GroupsPage(),
          ),
          GoRoute(
            path: '/contacts',
            builder: (context, state) => const ContactsPage(),
          ),
          GoRoute(
            path: '/resources',
            builder: (context, state) => const ResourcesPage(),
          ),
          GoRoute(
            path: '/payments',
            builder: (context, state) => const PaymentsPage(),
          ),
          GoRoute(
            path: '/settings',
            builder: (context, state) => const SettingsPage(),
          ),
          GoRoute(
            path: '/training',
            builder: (context, state) => const TrainingLibraryPage(),
          ),
          GoRoute(
            path: '/training/new',
            builder: (context, state) => const TrainingEditorPage(),
          ),
          GoRoute(
            path: '/training/:id',
            builder: (context, state) => TrainingDetailPage(
              planId: state.pathParameters['id']!,
            ),
          ),
          GoRoute(
            path: '/training/:id/edit',
            builder: (context, state) => TrainingEditorPage(
              planId: state.pathParameters['id'],
            ),
          ),
        ],
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            Text(
              'Page not found',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () => context.go('/'),
              child: const Text('Go Home'),
            ),
          ],
        ),
      ),
    ),
  );
});
