import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _matchDetailProvider =
    FutureProvider.autoDispose.family<Map, String>((ref, id) async {
  final res = await apiClient.get(Endpoints.matches.byId(id));
  final data = res.data;
  return (data is Map ? (data['data'] ?? data) : {}) as Map;
});

final _matchStatsProvider =
    FutureProvider.autoDispose.family<Map, String>((ref, id) async {
  try {
    final res = await apiClient.get(Endpoints.matches.stats(id));
    final data = res.data;
    return (data is Map ? (data['data'] ?? data) : {}) as Map;
  } catch (_) {
    return {};
  }
});

class MatchViewPage extends ConsumerWidget {
  const MatchViewPage({super.key, required this.matchId});
  final String matchId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final matchAsync = ref.watch(_matchDetailProvider(matchId));
    final statsAsync = ref.watch(_matchStatsProvider(matchId));

    return Scaffold(
      backgroundColor: kBackground,
      body: matchAsync.when(
        loading: () =>
            const LoadingWidget(message: 'Loading match...'),
        error: (e, _) => Scaffold(
          appBar: AppBar(title: const Text('Match')),
          body: ErrorWidget2(message: 'Failed to load match'),
        ),
        data: (match) {
          final homeTeam =
              (match['homeTeam'] as Map?)?['name']?.toString() ??
                  'Home Team';
          final awayTeam = match['isExternalOpponent'] == true
              ? match['externalOpponentName']?.toString() ??
                  'Opponent'
              : (match['awayTeam'] as Map?)?['name']?.toString() ??
                  'Away Team';
          final homeScore = match['homeScore'];
          final awayScore = match['awayScore'];
          final hasScore =
              homeScore != null && awayScore != null;
          final scheduledAt =
              match['scheduledAtUtc'] ?? match['scheduledAt'];
          DateTime? date = scheduledAt != null
              ? DateTime.tryParse(scheduledAt.toString())?.toLocal()
              : null;
          final location = match['location']?.toString();

          return CustomScrollView(
            slivers: [
              // Gradient header
              SliverAppBar(
                expandedHeight: 280,
                pinned: true,
                backgroundColor: kNavyDark,
                iconTheme: const IconThemeData(color: Colors.white),
                flexibleSpace: FlexibleSpaceBar(
                  background: Container(
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [kNavyDark, kNavyMid, kNavyLight],
                      ),
                    ),
                    child: SafeArea(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(
                            20, 60, 20, 20),
                        child: Column(
                          mainAxisAlignment:
                              MainAxisAlignment.center,
                          children: [
                            Row(
                              mainAxisAlignment:
                                  MainAxisAlignment.spaceEvenly,
                              children: [
                                _TeamHero(
                                    name: homeTeam,
                                    isHome: true),
                                Column(
                                  children: [
                                    if (hasScore)
                                      Text(
                                        '$homeScore – $awayScore',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 36,
                                          fontWeight:
                                              FontWeight.w800,
                                        ),
                                      )
                                    else
                                      Container(
                                        padding: const EdgeInsets
                                            .symmetric(
                                            horizontal: 16,
                                            vertical: 8),
                                        decoration: BoxDecoration(
                                          color: Colors.white
                                              .withValues(alpha: 0.1),
                                          borderRadius:
                                              BorderRadius.circular(
                                                  12),
                                          border: Border.all(
                                              color: Colors.white
                                                  .withValues(alpha: 
                                                      0.2)),
                                        ),
                                        child: const Text(
                                          'VS',
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: 20,
                                            fontWeight:
                                                FontWeight.w800,
                                          ),
                                        ),
                                      ),
                                    if (date != null) ...[
                                      const SizedBox(height: 8),
                                      Text(
                                        DateFormat('MMM d, y')
                                            .format(date),
                                        style: TextStyle(
                                          color: Colors.white
                                              .withValues(alpha: 0.6),
                                          fontSize: 12,
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                                _TeamHero(
                                    name: awayTeam,
                                    isHome: false),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),

              SliverPadding(
                padding: const EdgeInsets.all(16),
                sliver: SliverList(
                  delegate: SliverChildListDelegate([
                    // Match info card
                    if (date != null || location != null)
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: kCard,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: kBorder),
                        ),
                        child: Column(
                          children: [
                            if (date != null)
                              _InfoRow(
                                icon: Icons.calendar_today_outlined,
                                label: 'Date & Time',
                                value: DateFormat(
                                        'EEEE, MMMM d, y · h:mm a')
                                    .format(date),
                              ),
                            if (location != null) ...[
                              if (date != null)
                                const Divider(height: 20),
                              _InfoRow(
                                icon: Icons.place_outlined,
                                label: 'Location',
                                value: location,
                              ),
                            ],
                          ],
                        ),
                      ),

                    const SizedBox(height: 16),

                    // Stats
                    statsAsync.when(
                      loading: () => const ShimmerCard(height: 200),
                      error: (_, __) => const SizedBox.shrink(),
                      data: (stats) {
                        if (stats.isEmpty) {
                          return const EmptyStateWidget(
                            icon: Icons.bar_chart_outlined,
                            title: 'No statistics yet',
                            subtitle:
                                'Match statistics will appear here once recorded.',
                          );
                        }
                        return _StatsCard(stats: stats);
                      },
                    ),
                  ]),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _TeamHero extends StatelessWidget {
  const _TeamHero({required this.name, required this.isHome});
  final String name;
  final bool isHome;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          width: 64,
          height: 64,
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
          ),
          child: Icon(
            Icons.shield,
            color: Colors.white,
            size: 32,
          ),
        ),
        const SizedBox(height: 8),
        SizedBox(
          width: 100,
          child: Text(
            name,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({
    required this.icon,
    required this.label,
    required this.value,
  });
  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: kPrimary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, size: 16, color: kPrimary),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label,
                  style: const TextStyle(
                      fontSize: 11, color: kTextSecondary)),
              Text(value,
                  style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      color: kTextPrimary)),
            ],
          ),
        ),
      ],
    );
  }
}

class _StatsCard extends StatelessWidget {
  const _StatsCard({required this.stats});
  final Map stats;

  @override
  Widget build(BuildContext context) {
    final statItems = [
      _StatItem(
          label: 'Goals',
          home: _getCount(stats['goals']),
          away: _getCount(stats['goalsAgainst'])),
      _StatItem(
          label: 'Shots',
          home: _getCount(stats['shots']),
          away: _getCount(stats['shotsAgainst'])),
      _StatItem(
          label: 'Yellow Cards',
          home: _getCount(stats['yellowCards']),
          away: _getCount(stats['yellowCardsAgainst'])),
      _StatItem(
          label: 'Red Cards',
          home: _getCount(stats['redCards']),
          away: _getCount(stats['redCardsAgainst'])),
      _StatItem(
          label: 'Corners',
          home: _getCount(stats['corners']),
          away: _getCount(stats['cornersAgainst'])),
    ];

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Match Statistics',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: kTextPrimary,
            ),
          ),
          const SizedBox(height: 16),
          ...statItems.map((s) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: _StatRow(item: s),
              )),
        ],
      ),
    );
  }

  int _getCount(dynamic val) {
    if (val is List) return val.length;
    if (val is int) return val;
    return 0;
  }
}

class _StatItem {
  const _StatItem(
      {required this.label, required this.home, required this.away});
  final String label;
  final int home;
  final int away;
}

class _StatRow extends StatelessWidget {
  const _StatRow({required this.item});
  final _StatItem item;

  @override
  Widget build(BuildContext context) {
    final total = item.home + item.away;
    final homePct = total == 0 ? 0.5 : item.home / total;

    return Column(
      children: [
        Row(
          children: [
            Text('${item.home}',
                style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: kPrimary)),
            const Spacer(),
            Text(item.label,
                style: const TextStyle(
                    fontSize: 12, color: kTextSecondary)),
            const Spacer(),
            Text('${item.away}',
                style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: Color(0xFFF97316))),
          ],
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: Row(
            children: [
              Expanded(
                flex: (homePct * 100).round(),
                child: Container(
                    height: 5, color: kPrimary),
              ),
              Expanded(
                flex: ((1 - homePct) * 100).round(),
                child: Container(
                    height: 5,
                    color: const Color(0xFFF97316)),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
