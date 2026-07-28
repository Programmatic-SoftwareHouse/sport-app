import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _teamsProvider = FutureProvider.autoDispose<List>((ref) async {
  final res = await apiClient.get(Endpoints.teams.list);
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class TeamsPage extends ConsumerWidget {
  const TeamsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final teamsAsync = ref.watch(_teamsProvider);

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Teams'),
      ),
      body: teamsAsync.when(
        loading: () => const Padding(
          padding: EdgeInsets.all(16),
          child: ShimmerList(count: 5, itemHeight: 80),
        ),
        error: (e, _) => ErrorWidget2(
          message: 'Failed to load teams',
          onRetry: () => ref.invalidate(_teamsProvider),
        ),
        data: (teams) {
          if (teams.isEmpty) {
            return const EmptyStateWidget(
              icon: Icons.group_outlined,
              title: 'No teams yet',
              subtitle: 'Teams will appear here once created.',
            );
          }
          return GridView.builder(
            padding: const EdgeInsets.all(16),
            gridDelegate:
                const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 1.1,
            ),
            itemCount: teams.length,
            itemBuilder: (_, i) =>
                _TeamCard(team: teams[i] as Map),
          );
        },
      ),
    );
  }
}

class _TeamCard extends StatelessWidget {
  const _TeamCard({required this.team});
  final Map team;

  @override
  Widget build(BuildContext context) {
    final name = team['name']?.toString() ?? 'Team';
    final logoUrl = team['logoUrl']?.toString();
    final sport = (team['sport'] as Map?)?['name']?.toString();
    final playersCount = team['playersCount'] as int? ?? 0;

    final colors = [
      [kPrimary, const Color(0xFF6366F1)],
      [const Color(0xFF10B981), const Color(0xFF059669)],
      [const Color(0xFF8B5CF6), const Color(0xFFA78BFA)],
      [kSecondary, const Color(0xFFF97316)],
      [const Color(0xFFEAB308), const Color(0xFFF97316)],
    ];
    final colorPair = colors[name.hashCode.abs() % colors.length];

    return Container(
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        children: [
          Container(
            height: 4,
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: colorPair),
              borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(16)),
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: colorPair[0].withValues(alpha: 0.1),
                    backgroundImage: logoUrl != null
                        ? NetworkImage(logoUrl)
                        : null,
                    child: logoUrl == null
                        ? Icon(Icons.shield,
                            color: colorPair[0], size: 24)
                        : null,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    name,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: kTextPrimary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                  ),
                  if (sport != null) ...[
                    const SizedBox(height: 2),
                    Text(
                      sport,
                      style: const TextStyle(
                          fontSize: 11, color: kTextSecondary),
                    ),
                  ],
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.people_outline,
                          size: 12, color: colorPair[0]),
                      const SizedBox(width: 3),
                      Text(
                        '$playersCount players',
                        style: TextStyle(
                          fontSize: 11,
                          color: colorPair[0],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
