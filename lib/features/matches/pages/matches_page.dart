import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _matchesProvider = FutureProvider.autoDispose<List>((ref) async {
  final res = await apiClient.get(Endpoints.matches.list);
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class MatchesPage extends ConsumerStatefulWidget {
  const MatchesPage({super.key});

  @override
  ConsumerState<MatchesPage> createState() => _MatchesPageState();
}

class _MatchesPageState extends ConsumerState<MatchesPage>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final matchesAsync = ref.watch(_matchesProvider);
    final now = DateTime.now();
    final startOfToday = DateTime(now.year, now.month, now.day);

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Matches'),
        bottom: TabBar(
          controller: _tabController,
          labelColor: kPrimary,
          unselectedLabelColor: kTextSecondary,
          indicatorColor: kPrimary,
          indicatorSize: TabBarIndicatorSize.label,
          tabs: const [
            Tab(text: 'Upcoming'),
            Tab(text: 'Past'),
            Tab(text: 'All'),
          ],
        ),
      ),
      body: matchesAsync.when(
        loading: () =>
            const LoadingWidget(message: 'Loading matches...'),
        error: (e, _) => ErrorWidget2(
          message: 'Failed to load matches',
          onRetry: () => ref.invalidate(_matchesProvider),
        ),
        data: (matches) {
          final upcoming = matches.where((m) {
            final dt = m['scheduledAtUtc'] ?? m['scheduledAt'];
            if (dt == null) return false;
            return DateTime.tryParse(dt.toString())
                    ?.isAfter(startOfToday) ??
                false;
          }).toList()
            ..sort((a, b) {
              final ta = DateTime.tryParse(
                      (a['scheduledAtUtc'] ?? a['scheduledAt'])
                              ?.toString() ??
                          '') ??
                  DateTime(2099);
              final tb = DateTime.tryParse(
                      (b['scheduledAtUtc'] ?? b['scheduledAt'])
                              ?.toString() ??
                          '') ??
                  DateTime(2099);
              return ta.compareTo(tb);
            });

          final past = matches.where((m) {
            final dt = m['scheduledAtUtc'] ?? m['scheduledAt'];
            if (dt == null) return false;
            return DateTime.tryParse(dt.toString())
                    ?.isBefore(startOfToday) ??
                false;
          }).toList()
            ..sort((a, b) {
              final ta = DateTime.tryParse(
                      (a['scheduledAtUtc'] ?? a['scheduledAt'])
                              ?.toString() ??
                          '') ??
                  DateTime(2000);
              final tb = DateTime.tryParse(
                      (b['scheduledAtUtc'] ?? b['scheduledAt'])
                              ?.toString() ??
                          '') ??
                  DateTime(2000);
              return tb.compareTo(ta);
            });

          return TabBarView(
            controller: _tabController,
            children: [
              _MatchList(
                  matches: upcoming,
                  emptyTitle: 'No upcoming matches',
                  emptySubtitle: 'No matches scheduled ahead.'),
              _MatchList(
                  matches: past,
                  emptyTitle: 'No past matches',
                  emptySubtitle: ''),
              _MatchList(
                  matches: matches,
                  emptyTitle: 'No matches found',
                  emptySubtitle:
                      'Matches will appear here once added.'),
            ],
          );
        },
      ),
    );
  }
}

class _MatchList extends StatelessWidget {
  const _MatchList({
    required this.matches,
    required this.emptyTitle,
    required this.emptySubtitle,
  });
  final List matches;
  final String emptyTitle;
  final String emptySubtitle;

  @override
  Widget build(BuildContext context) {
    if (matches.isEmpty) {
      return EmptyStateWidget(
        icon: Icons.sports_outlined,
        title: emptyTitle,
        subtitle: emptySubtitle,
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: matches.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, i) => _MatchTile(match: matches[i] as Map),
    );
  }
}

class _MatchTile extends StatelessWidget {
  const _MatchTile({required this.match});
  final Map match;

  @override
  Widget build(BuildContext context) {
    final homeTeam = (match['homeTeam'] as Map?)?['name']?.toString() ??
        'Home Team';
    final awayTeam = match['isExternalOpponent'] == true
        ? match['externalOpponentName']?.toString() ?? 'Opponent'
        : (match['awayTeam'] as Map?)?['name']?.toString() ?? 'Away Team';
    final scheduledAt =
        match['scheduledAtUtc'] ?? match['scheduledAt'];
    DateTime? date = scheduledAt != null
        ? DateTime.tryParse(scheduledAt.toString())?.toLocal()
        : null;
    final location = match['location']?.toString();
    final matchId = match['id']?.toString();

    final homeScore = match['homeScore'];
    final awayScore = match['awayScore'];
    final hasScore =
        homeScore != null && awayScore != null;

    return GestureDetector(
      onTap: matchId != null
          ? () => context.go('/matches/$matchId')
          : null,
      child: Container(
        decoration: BoxDecoration(
          color: kCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: kBorder),
        ),
        child: Column(
          children: [
            // Top accent
            Container(
              height: 3,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [kPrimary, Color(0xFF6366F1)],
                ),
                borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(16)),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _TeamColumn(
                            name: homeTeam,
                            isHome: true),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12),
                        child: hasScore
                            ? _ScoreBadge(
                                home: homeScore.toString(),
                                away: awayScore.toString(),
                              )
                            : Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 12, vertical: 6),
                                decoration: BoxDecoration(
                                  color: kSurface,
                                  borderRadius:
                                      BorderRadius.circular(8),
                                ),
                                child: const Text(
                                  'VS',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                    color: kTextSecondary,
                                  ),
                                ),
                              ),
                      ),
                      Expanded(
                        child: _TeamColumn(
                            name: awayTeam,
                            isHome: false),
                      ),
                    ],
                  ),
                  if (date != null || location != null) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: kSurface,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          if (date != null) ...[
                            const Icon(Icons.access_time,
                                size: 13, color: kTextSecondary),
                            const SizedBox(width: 4),
                            Text(
                              DateFormat('EEE, MMM d · h:mm a')
                                  .format(date),
                              style: const TextStyle(
                                  fontSize: 11,
                                  color: kTextSecondary),
                            ),
                          ],
                          if (location != null) ...[
                            const SizedBox(width: 12),
                            const Icon(Icons.place_outlined,
                                size: 13, color: kTextSecondary),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                location,
                                style: const TextStyle(
                                    fontSize: 11,
                                    color: kTextSecondary),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TeamColumn extends StatelessWidget {
  const _TeamColumn({required this.name, required this.isHome});
  final String name;
  final bool isHome;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: isHome
                ? kPrimary.withValues(alpha: 0.1)
                : const Color(0xFFF97316).withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            Icons.shield,
            color: isHome ? kPrimary : const Color(0xFFF97316),
            size: 24,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          name,
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: kTextPrimary,
          ),
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
}

class _ScoreBadge extends StatelessWidget {
  const _ScoreBadge({required this.home, required this.away});
  final String home;
  final String away;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [kNavyDark, kNavyMid],
        ),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        '$home – $away',
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w800,
          fontSize: 18,
        ),
      ),
    );
  }
}
