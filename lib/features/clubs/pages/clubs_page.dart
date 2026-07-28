import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/config/app_config.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _clubOverviewProvider =
    FutureProvider.autoDispose.family<Map, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.clubs.byId(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is Map) return d;
  }
  return {};
});

String _getInitials(String name) {
  final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
  if (parts.length >= 2) {
    return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
  }
  return name.substring(0, name.length.clamp(0, 2)).toUpperCase().isEmpty
      ? '?'
      : name.substring(0, name.length.clamp(0, 2)).toUpperCase();
}

class ClubsPage extends ConsumerWidget {
  const ClubsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    if (clubId == null) {
      return Scaffold(
        backgroundColor: kBackground,
        appBar: AppBar(
          leading: const MenuButton(),
          title: Text(AppConfig.clubName),
        ),
        body: const EmptyStateWidget(
          icon: Icons.business_outlined,
          title: 'No club configured',
          subtitle: 'Set a CLUB_ID in the app configuration.',
        ),
      );
    }

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: Text(AppConfig.clubName),
      ),
      body: _ClubOverviewBody(clubId: clubId),
    );
  }
}

class _ClubOverviewBody extends ConsumerWidget {
  const _ClubOverviewBody({required this.clubId});
  final String clubId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final clubAsync = ref.watch(_clubOverviewProvider(clubId));

    return clubAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 4, itemHeight: 100),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load club',
        onRetry: () => ref.invalidate(_clubOverviewProvider(clubId)),
      ),
      data: (club) {
        if (club.isEmpty) {
          return const EmptyStateWidget(
            icon: Icons.business_outlined,
            title: 'Club not found',
          );
        }
        final name = club['name']?.toString() ?? AppConfig.clubName;
        final description = club['description']?.toString() ?? '';
        final inviteCode = club['inviteCode']?.toString() ?? '';
        final isActive = club['isActive'] as bool? ?? true;
        final logoUrl = club['logoUrl']?.toString();
        final sports = (club['sports'] as List? ?? [])
            .map((s) => s as Map)
            .toList();
        final totalMembers = sports.fold<int>(
            0, (s, sp) => s + ((sp['members'] as List?)?.length ?? 0));
        final totalGroups = sports.fold<int>(
            0, (s, sp) => s + ((sp['groups'] as List?)?.length ?? 0));
        final totalRoles = sports.fold<int>(
            0, (s, sp) => s + ((sp['roles'] as List?)?.length ?? 0));

        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(_clubOverviewProvider(clubId)),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Hero banner
              Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [kNavyDark, kNavyMid, kNavyLight],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Logo
                        CircleAvatar(
                          radius: 30,
                          backgroundColor:
                              Colors.white.withValues(alpha: 0.15),
                          backgroundImage: logoUrl != null && logoUrl.isNotEmpty
                              ? NetworkImage(logoUrl)
                              : null,
                          child:
                              logoUrl == null || logoUrl.isEmpty
                                  ? Text(
                                      _getInitials(name),
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w700,
                                        fontSize: 18,
                                      ),
                                    )
                                  : null,
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                name,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 20,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              if (description.isNotEmpty) ...[
                                const SizedBox(height: 4),
                                Text(
                                  description,
                                  style: TextStyle(
                                    color: Colors.white
                                        .withValues(alpha: 0.6),
                                    fontSize: 13,
                                  ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                              const SizedBox(height: 6),
                              Row(
                                children: [
                                  if (inviteCode.isNotEmpty)
                                    Text(
                                      '#$inviteCode',
                                      style: TextStyle(
                                        color: Colors.white
                                            .withValues(alpha: 0.4),
                                        fontSize: 11,
                                        fontFamily: 'monospace',
                                      ),
                                    ),
                                  if (!isActive) ...[
                                    const SizedBox(width: 8),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 8, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: Colors.white
                                            .withValues(alpha: 0.1),
                                        borderRadius:
                                            BorderRadius.circular(6),
                                      ),
                                      child: Text(
                                        'Inactive',
                                        style: TextStyle(
                                          color: Colors.white
                                              .withValues(alpha: 0.5),
                                          fontSize: 11,
                                        ),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    const Divider(color: Colors.white24),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        _StatBox(
                            value: '${sports.length}', label: 'Sports'),
                        _StatBox(
                            value: '$totalMembers', label: 'Members'),
                        _StatBox(
                            value: '$totalGroups', label: 'Groups'),
                        _StatBox(
                            value: '$totalRoles', label: 'Roles'),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Quick actions
              const Padding(
                padding: EdgeInsets.only(left: 4, bottom: 10),
                child: Text(
                  'QUICK ACTIONS',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: kTextSecondary,
                    letterSpacing: 0.8,
                  ),
                ),
              ),
              _ActionGrid(
                actions: [
                  _QuickAction(
                    icon: Icons.people_outline,
                    label: 'Members',
                    color: kPrimary,
                    onTap: () => context.go('/members'),
                  ),
                  _QuickAction(
                    icon: Icons.shield_outlined,
                    label: 'Roles',
                    color: const Color(0xFF7C3AED),
                    onTap: () => context.go('/roles'),
                  ),
                  _QuickAction(
                    icon: Icons.list_alt_outlined,
                    label: 'Lobby',
                    color: const Color(0xFF059669),
                    onTap: () => context.go('/lobby'),
                  ),
                  _QuickAction(
                    icon: Icons.settings_outlined,
                    label: 'Settings',
                    color: const Color(0xFFD97706),
                    onTap: () => context.go('/settings'),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Sports list
              if (sports.isNotEmpty) ...[
                const Padding(
                  padding: EdgeInsets.only(left: 4, bottom: 10),
                  child: Text(
                    'SPORTS',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: kTextSecondary,
                      letterSpacing: 0.8,
                    ),
                  ),
                ),
                ...sports.map((sport) {
                  final sportName =
                      sport['name']?.toString() ?? 'Sport';
                  final isActive =
                      sport['isActive'] as bool? ?? true;
                  final members =
                      (sport['members'] as List?)?.length ?? 0;
                  final groups =
                      (sport['groups'] as List?)?.length ?? 0;
                  final roles =
                      (sport['roles'] as List?)?.length ?? 0;

                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: kCard,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: kBorder),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              color:
                                  isActive ? kNavyDark : kSurface,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Center(
                              child: Text(
                                _getInitials(sportName),
                                style: TextStyle(
                                  color: isActive
                                      ? Colors.white
                                      : kTextSecondary,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment:
                                  CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Text(
                                      sportName,
                                      style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    Container(
                                      padding:
                                          const EdgeInsets.symmetric(
                                              horizontal: 6,
                                              vertical: 2),
                                      decoration: BoxDecoration(
                                        color: isActive
                                            ? const Color(0xFFE8F5E9)
                                            : kSurface,
                                        borderRadius:
                                            BorderRadius.circular(4),
                                      ),
                                      child: Text(
                                        isActive
                                            ? 'Active'
                                            : 'Inactive',
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w600,
                                          color: isActive
                                              ? const Color(0xFF2E7D32)
                                              : kTextSecondary,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '$members members · $roles roles · $groups groups',
                                  style: const TextStyle(
                                      fontSize: 12,
                                      color: kTextSecondary),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _StatBox extends StatelessWidget {
  const _StatBox({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 22,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.5),
              fontSize: 11,
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickAction {
  const _QuickAction({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;
}

class _ActionGrid extends StatelessWidget {
  const _ActionGrid({required this.actions});
  final List<_QuickAction> actions;

  @override
  Widget build(BuildContext context) {
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 12,
      crossAxisSpacing: 12,
      childAspectRatio: 2.0,
      children: actions.map((a) {
        return GestureDetector(
          onTap: a.onTap,
          child: Container(
            decoration: BoxDecoration(
              color: kCard,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: kBorder),
            ),
            child: Row(
              children: [
                const SizedBox(width: 16),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: a.color.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(a.icon, size: 20, color: a.color),
                ),
                const SizedBox(width: 12),
                Text(
                  a.label,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: kTextPrimary,
                  ),
                ),
              ],
            ),
          ),
        );
      }).toList(),
    );
  }
}
