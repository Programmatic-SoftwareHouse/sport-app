import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';
import 'package:nadina/shared/widgets/stat_card.dart';

final _dashboardProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, clubId) async {
  final results = await Future.wait([
    apiClient.get(Endpoints.matches.list).then((r) => r.data).catchError((_) => {'data': []}),
    apiClient.get(Endpoints.calendar.events(clubId)).then((r) => r.data).catchError((_) => {'data': []}),
    apiClient.get(Endpoints.clubs.posts(clubId), queryParameters: {'page': 1, 'pageSize': 5}).then((r) => r.data).catchError((_) => {'data': {'items': []}}),
    apiClient.get(Endpoints.contacts.byClub(clubId)).then((r) => r.data).catchError((_) => {'data': {'items': []}}),
    apiClient.get(Endpoints.profile.me).then((r) => r.data).catchError((_) => {}),
  ]);
  return {
    'matches': results[0],
    'events': results[1],
    'posts': results[2],
    'contacts': results[3],
    'profile': results[4],
  };
});

class DashboardPage extends ConsumerWidget {
  const DashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      body: CustomScrollView(
        slivers: [
          // App bar
          SliverAppBar(
            expandedHeight: 0,
            floating: true,
            snap: true,
            backgroundColor: kCard,
            surfaceTintColor: Colors.transparent,
            leading: const MenuButton(),
            title: const Text('Dashboard'),
            actions: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined, color: kTextPrimary),
                onPressed: () {},
              ),
            ],
          ),

          if (clubId == null)
            SliverFillRemaining(
              child: EmptyStateWidget(
                icon: Icons.shield_outlined,
                title: 'No club selected',
                subtitle: 'Go to Clubs and select a club to view the dashboard.',
                action: ElevatedButton(
                  onPressed: () => context.go('/clubs'),
                  child: const Text('Select Club'),
                ),
              ),
            )
          else
            _DashboardContent(clubId: clubId),
        ],
      ),
    );
  }
}

class _DashboardContent extends ConsumerWidget {
  const _DashboardContent({required this.clubId});
  final String clubId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_dashboardProvider(clubId));
    final session = ref.watch(sessionProvider);

    return async.when(
      loading: () => const SliverFillRemaining(
        child: LoadingWidget(message: 'Loading dashboard...'),
      ),
      error: (e, _) => SliverFillRemaining(
        child: ErrorWidget2(
          message: 'Failed to load dashboard',
          onRetry: () => ref.invalidate(_dashboardProvider(clubId)),
        ),
      ),
      data: (data) {
        final profile = data['profile'];
        String userName = 'there';
        if (profile is Map) {
          final profileData = profile['data'];
          if (profileData is Map) {
            userName = profileData['userName']?.toString() ??
                profileData['displayName']?.toString() ??
                session.userName ??
                'there';
          }
        } else {
          userName = session.userName ?? 'there';
        }

        final matchesData = data['matches'];
        final List rawMatches = (matchesData is Map
            ? matchesData['data'] ?? []
            : []) as List? ?? [];

        final eventsData = data['events'];
        final List rawEvents = (eventsData is Map
            ? eventsData['data'] ?? []
            : []) as List? ?? [];

        final postsData = data['posts'];
        final List rawPosts = (postsData is Map
            ? (postsData['data'] is Map
                ? (postsData['data']['items'] ?? [])
                : postsData['data'] ?? [])
            : []) as List? ?? [];

        final now = DateTime.now();
        final startOfToday = DateTime(now.year, now.month, now.day);

        final upcomingMatches = rawMatches.where((m) {
          final dt = m['scheduledAtUtc'] ?? m['scheduledAt'];
          if (dt == null) return false;
          return DateTime.tryParse(dt.toString())
                  ?.isAfter(startOfToday) ??
              false;
        }).toList()
          ..sort((a, b) {
            final ta = DateTime.tryParse(
                    (a['scheduledAtUtc'] ?? a['scheduledAt'])?.toString() ??
                        '') ??
                DateTime(2099);
            final tb = DateTime.tryParse(
                    (b['scheduledAtUtc'] ?? b['scheduledAt'])?.toString() ??
                        '') ??
                DateTime(2099);
            return ta.compareTo(tb);
          });

        final thirtyDays =
            startOfToday.add(const Duration(days: 30));
        final upcomingEvents = rawEvents.where((e) {
          final dt = e['startsAtUtc'] ?? e['startsAt'];
          if (dt == null) return false;
          final t = DateTime.tryParse(dt.toString());
          return t != null &&
              t.isAfter(startOfToday) &&
              t.isBefore(thirtyDays);
        }).toList()
          ..sort((a, b) {
            final ta = DateTime.tryParse(
                    (a['startsAtUtc'] ?? a['startsAt'])?.toString() ??
                        '') ??
                DateTime(2099);
            final tb = DateTime.tryParse(
                    (b['startsAtUtc'] ?? b['startsAt'])?.toString() ??
                        '') ??
                DateTime(2099);
            return ta.compareTo(tb);
          });

        return SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
          sliver: SliverList(
            delegate: SliverChildListDelegate([
              const SizedBox(height: 16),
              // Welcome banner
              _WelcomeBanner(userName: userName),
              const SizedBox(height: 16),
              // Stat cards
              GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 1.6,
                children: [
                  StatCard(
                    title: 'Upcoming Matches',
                    value: '${upcomingMatches.length}',
                    icon: Icons.sports_outlined,
                    iconBg: kPrimary.withValues(alpha: 0.1),
                    iconColor: kPrimary,
                  ),
                  StatCard(
                    title: 'Events (30d)',
                    value: '${upcomingEvents.length}',
                    icon: Icons.calendar_today_outlined,
                    iconBg: const Color(0xFF8B5CF6).withValues(alpha: 0.1),
                    iconColor: const Color(0xFF8B5CF6),
                  ),
                  StatCard(
                    title: 'Posts',
                    value: '${rawPosts.length}',
                    icon: Icons.article_outlined,
                    iconBg: const Color(0xFF10B981).withValues(alpha: 0.1),
                    iconColor: const Color(0xFF10B981),
                  ),
                  StatCard(
                    title: 'Active',
                    value: 'Live',
                    icon: Icons.bolt_outlined,
                    iconBg: kSecondary.withValues(alpha: 0.1),
                    iconColor: kSecondary,
                  ),
                ],
              ),

              if (upcomingMatches.isNotEmpty) ...[
                const SizedBox(height: 20),
                _SectionHeader(
                  title: 'Upcoming Matches',
                  icon: Icons.sports,
                  iconColor: kPrimary,
                  onViewAll: () => context.go('/matches'),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 160,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: upcomingMatches.take(6).length,
                    separatorBuilder: (_, __) =>
                        const SizedBox(width: 12),
                    itemBuilder: (_, i) {
                      final m = upcomingMatches[i] as Map;
                      return _MatchCard(
                        match: m,
                        onTap: () =>
                            context.go('/matches/${m['id']}'),
                      );
                    },
                  ),
                ),
              ],

              if (upcomingEvents.isNotEmpty) ...[
                const SizedBox(height: 20),
                _SectionHeader(
                  title: 'Upcoming Events',
                  icon: Icons.calendar_today,
                  iconColor: const Color(0xFF8B5CF6),
                  onViewAll: () => context.go('/calendar'),
                ),
                const SizedBox(height: 8),
                Container(
                  decoration: BoxDecoration(
                    color: kCard,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: kBorder),
                  ),
                  child: Column(
                    children: upcomingEvents
                        .take(5)
                        .map<Widget>((e) => _EventRow(
                              event: e as Map,
                              onTap: () => context.push(
                                '/calendar/event',
                                extra: e,
                              ),
                            ))
                        .toList(),
                  ),
                ),
              ],

              if (rawPosts.isNotEmpty) ...[
                const SizedBox(height: 20),
                _SectionHeader(
                  title: 'Posts Wall',
                  icon: Icons.article,
                  iconColor: const Color(0xFF10B981),
                  onViewAll: () => context.go('/posts'),
                ),
                const SizedBox(height: 8),
                ...rawPosts.take(3).map((p) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _PostCard(post: p as Map),
                    )),
              ],
            ]),
          ),
        );
      },
    );
  }
}

class _WelcomeBanner extends StatelessWidget {
  const _WelcomeBanner({required this.userName});
  final String userName;

  @override
  Widget build(BuildContext context) {
    final today = DateFormat('EEEE, MMMM d').format(DateTime.now());
    return Container(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [kNavyDark, kNavyMid, kNavyLight],
        ),
        borderRadius: BorderRadius.circular(20),
      ),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                      color: Colors.white.withValues(alpha: 0.15)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: Color(0xFF34D399),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      today,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            'Welcome back, $userName 👋',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 22,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            "Here's what's happening across your sports platform today.",
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.55),
              fontSize: 13,
            ),
          ),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.title,
    required this.icon,
    required this.iconColor,
    this.onViewAll,
  });
  final String title;
  final IconData icon;
  final Color iconColor;
  final VoidCallback? onViewAll;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(6),
          decoration: BoxDecoration(
            color: iconColor.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, size: 16, color: iconColor),
        ),
        const SizedBox(width: 10),
        Text(
          title,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: kTextPrimary,
          ),
        ),
        const Spacer(),
        if (onViewAll != null)
          TextButton(
            onPressed: onViewAll,
            style: TextButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            child: const Row(
              children: [
                Text('View all', style: TextStyle(fontSize: 13)),
                SizedBox(width: 2),
                Icon(Icons.chevron_right, size: 16),
              ],
            ),
          ),
      ],
    );
  }
}

class _MatchCard extends StatelessWidget {
  const _MatchCard({required this.match, required this.onTap});
  final Map match;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final homeTeam = (match['homeTeam'] as Map?)?['name']?.toString() ??
        'Home Team';
    final awayTeam = match['isExternalOpponent'] == true
        ? match['externalOpponentName']?.toString() ?? 'Opponent'
        : (match['awayTeam'] as Map?)?['name']?.toString() ?? 'Away Team';
    final scheduledAt = match['scheduledAtUtc'] ?? match['scheduledAt'];
    DateTime? date;
    if (scheduledAt != null) {
      date = DateTime.tryParse(scheduledAt.toString());
    }

    final now = DateTime.now();
    String? urgency;
    if (date != null) {
      final diff = date.difference(DateTime(now.year, now.month, now.day)).inDays;
      if (diff == 0) {
        urgency = 'Today';
      } else if (diff == 1) {
        urgency = 'Tomorrow';
      } else if (diff <= 7) {
        urgency = 'In ${diff}d';
      }
    }

    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 200,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: kCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: kBorder),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEFF4FF),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text(
                    'FIXTURE',
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      color: kPrimary,
                      letterSpacing: 0.5,
                    ),
                  ),
                ),
                if (urgency != null)
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 7, vertical: 3),
                    decoration: BoxDecoration(
                      color: urgency == 'Today'
                          ? kSecondary
                          : urgency == 'Tomorrow'
                              ? const Color(0xFFF97316)
                              : kPrimary,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      urgency,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 9,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
              ],
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                Expanded(
                  child: Column(
                    children: [
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEFF4FF),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(
                          Icons.shield,
                          color: kPrimary,
                          size: 18,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        homeTeam,
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          color: kTextPrimary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: kSurface,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Text(
                    'VS',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: kTextSecondary,
                    ),
                  ),
                ),
                Expanded(
                  child: Column(
                    children: [
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFF4F0),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(
                          Icons.shield,
                          color: Color(0xFFF97316),
                          size: 18,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        awayTeam,
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          color: kTextPrimary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            if (date != null)
              Row(
                children: [
                  const Icon(Icons.access_time,
                      size: 11, color: kTextSecondary),
                  const SizedBox(width: 4),
                  Text(
                    DateFormat('MMM d · h:mm a').format(date.toLocal()),
                    style: const TextStyle(
                      fontSize: 10,
                      color: kTextSecondary,
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _EventRow extends StatelessWidget {
  const _EventRow({required this.event, required this.onTap});
  final Map event;
  final VoidCallback onTap;

  static const _typeColors = {
    'Game': Color(0xFF3B82F6),
    'Practice': Color(0xFF10B981),
    'Meeting': Color(0xFF8B5CF6),
    'Camp': Color(0xFFF97316),
    'Cup': Color(0xFFEAB308),
  };

  @override
  Widget build(BuildContext context) {
    final title =
        event['title']?.toString() ?? 'Untitled event';
    final type = event['eventType']?.toString() ?? 'Other';
    final color = _typeColors[type] ?? kTextSecondary;
    final startsAt =
        event['startsAtUtc'] ?? event['startsAt'];
    DateTime? date = startsAt != null
        ? DateTime.tryParse(startsAt.toString())?.toLocal()
        : null;

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            if (date != null)
              Container(
                width: 44,
                padding: const EdgeInsets.symmetric(vertical: 6),
                decoration: BoxDecoration(
                  color: kSurface,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Column(
                  children: [
                    Text(
                      DateFormat('MMM').format(date).toUpperCase(),
                      style: const TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w600,
                          color: kTextSecondary),
                    ),
                    Text(
                      '${date.day}',
                      style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: kTextPrimary,
                          height: 1.1),
                    ),
                  ],
                ),
              ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 7, vertical: 3),
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          type,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w600,
                            color: color,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                      color: kTextPrimary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  if (date != null)
                    Text(
                      DateFormat('h:mm a').format(date),
                      style: const TextStyle(
                          fontSize: 11, color: kTextSecondary),
                    ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right,
                size: 16, color: kTextSecondary),
          ],
        ),
      ),
    );
  }
}

class _PostCard extends StatelessWidget {
  const _PostCard({required this.post});
  final Map post;

  @override
  Widget build(BuildContext context) {
    final title = post['title']?.toString() ?? 'Untitled';
    final content = post['content']?.toString() ?? '';
    final author = post['authorDisplayName']?.toString() ?? '';
    final isSticky = post['isSticky'] == true;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (isSticky)
                Container(
                  margin: const EdgeInsets.only(right: 8),
                  padding: const EdgeInsets.symmetric(
                      horizontal: 7, vertical: 3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF3DC),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.push_pin,
                          size: 11, color: Color(0xFF9A6A12)),
                      SizedBox(width: 3),
                      Text(
                        'Sticky',
                        style: TextStyle(
                            fontSize: 10,
                            color: Color(0xFF9A6A12),
                            fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
              const Spacer(),
              const Icon(Icons.chevron_right,
                  size: 16, color: kTextSecondary),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            title,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: kTextPrimary,
            ),
          ),
          if (content.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              content,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                  fontSize: 13, color: kTextSecondary),
            ),
          ],
          if (author.isNotEmpty) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.person_outline,
                    size: 12, color: kTextSecondary),
                const SizedBox(width: 4),
                Text(
                  'By $author',
                  style: const TextStyle(
                      fontSize: 11, color: kTextSecondary),
                ),
                const SizedBox(width: 12),
                const Icon(Icons.comment_outlined,
                    size: 12, color: kTextSecondary),
                const SizedBox(width: 4),
                Text(
                  '${post['commentCount'] ?? 0}',
                  style: const TextStyle(
                      fontSize: 11, color: kTextSecondary),
                ),
                const SizedBox(width: 12),
                const Icon(Icons.thumb_up_outlined,
                    size: 12, color: kTextSecondary),
                const SizedBox(width: 4),
                Text(
                  '${post['reactionCount'] ?? 0}',
                  style: const TextStyle(
                      fontSize: 11, color: kTextSecondary),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
