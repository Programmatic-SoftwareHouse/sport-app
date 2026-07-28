import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _tournamentsProvider =
    FutureProvider.autoDispose.family<List, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.tournaments.byClub(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class TournamentsPage extends ConsumerWidget {
  const TournamentsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Tournaments'),
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.emoji_events_outlined,
              title: 'No club selected',
              subtitle: 'Select a club to view tournaments.',
            )
          : _TournamentsList(clubId: clubId),
    );
  }
}

class _TournamentsList extends ConsumerWidget {
  const _TournamentsList({required this.clubId});
  final String clubId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_tournamentsProvider(clubId));

    return async.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 4, itemHeight: 90),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load tournaments',
        onRetry: () =>
            ref.invalidate(_tournamentsProvider(clubId)),
      ),
      data: (tournaments) {
        if (tournaments.isEmpty) {
          return const EmptyStateWidget(
            icon: Icons.emoji_events_outlined,
            title: 'No tournaments yet',
            subtitle: 'Tournaments will appear here once created.',
          );
        }
        return ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: tournaments.length,
          separatorBuilder: (_, __) => const SizedBox(height: 12),
          itemBuilder: (_, i) =>
              _TournamentCard(tournament: tournaments[i] as Map),
        );
      },
    );
  }
}

class _TournamentCard extends StatelessWidget {
  const _TournamentCard({required this.tournament});
  final Map tournament;

  @override
  Widget build(BuildContext context) {
    final name = tournament['name']?.toString() ?? 'Tournament';
    final status = tournament['status']?.toString() ?? '';
    final sport = (tournament['sport'] as Map?)?['name']?.toString();
    final teamsCount = tournament['teamsCount'] as int? ?? 0;
    final matchesCount = tournament['matchesCount'] as int? ?? 0;

    Color statusColor;
    switch (status.toLowerCase()) {
      case 'active':
      case 'ongoing':
        statusColor = const Color(0xFF10B981);
        break;
      case 'upcoming':
      case 'scheduled':
        statusColor = kPrimary;
        break;
      case 'completed':
      case 'finished':
        statusColor = kTextSecondary;
        break;
      default:
        statusColor = kTextSecondary;
    }

    return Container(
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        children: [
          Container(
            height: 3,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                  colors: [Color(0xFFEAB308), Color(0xFFF97316)]),
              borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(16)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [
                        Color(0xFFEAB308),
                        Color(0xFFF97316)
                      ],
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.emoji_events,
                      color: Colors.white, size: 24),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(name,
                          style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: kTextPrimary)),
                      if (sport != null) ...[
                        const SizedBox(height: 2),
                        Text(sport,
                            style: const TextStyle(
                                fontSize: 12,
                                color: kTextSecondary)),
                      ],
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          _InfoChip(
                            icon: Icons.group_outlined,
                            label: '$teamsCount teams',
                          ),
                          const SizedBox(width: 8),
                          _InfoChip(
                            icon: Icons.sports_outlined,
                            label: '$matchesCount matches',
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: statusColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    status.isEmpty ? 'Active' : status,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: statusColor,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 12, color: kTextSecondary),
        const SizedBox(width: 3),
        Text(label,
            style: const TextStyle(
                fontSize: 11, color: kTextSecondary)),
      ],
    );
  }
}
