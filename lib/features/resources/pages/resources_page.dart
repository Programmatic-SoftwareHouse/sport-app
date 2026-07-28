import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _resourcesProvider =
    FutureProvider.autoDispose.family<List, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.resources.list(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class ResourcesPage extends ConsumerWidget {
  const ResourcesPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Resources'),
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.meeting_room_outlined,
              title: 'No club selected',
              subtitle: 'Select a club to view resources.',
            )
          : _ResourcesList(clubId: clubId),
    );
  }
}

class _ResourcesList extends ConsumerWidget {
  const _ResourcesList({required this.clubId});
  final String clubId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final resourcesAsync = ref.watch(_resourcesProvider(clubId));

    return resourcesAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 5, itemHeight: 80),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load resources',
        onRetry: () =>
            ref.invalidate(_resourcesProvider(clubId)),
      ),
      data: (resources) {
        if (resources.isEmpty) {
          return const EmptyStateWidget(
            icon: Icons.meeting_room_outlined,
            title: 'No resources yet',
            subtitle: 'Resources will appear here once added.',
          );
        }
        return ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: resources.length,
          separatorBuilder: (_, __) =>
              const SizedBox(height: 10),
          itemBuilder: (_, i) =>
              _ResourceCard(resource: resources[i] as Map),
        );
      },
    );
  }
}

class _ResourceCard extends StatelessWidget {
  const _ResourceCard({required this.resource});
  final Map resource;

  @override
  Widget build(BuildContext context) {
    final name = resource['name']?.toString() ?? 'Resource';
    final description = resource['description']?.toString();
    final type =
        (resource['resourceType'] as Map?)?['name']?.toString() ??
            resource['type']?.toString() ??
            '';
    final capacity = resource['capacity'] as int?;
    final isAvailable = resource['isAvailable'] != false;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: kBorder),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: isAvailable
                  ? const Color(0xFF10B981).withValues(alpha: 0.1)
                  : kSurface,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              Icons.meeting_room_outlined,
              color: isAvailable
                  ? const Color(0xFF10B981)
                  : kTextSecondary,
              size: 22,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name,
                    style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: kTextPrimary)),
                if (description != null &&
                    description.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(description,
                      style: const TextStyle(
                          fontSize: 12, color: kTextSecondary),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis),
                ],
                const SizedBox(height: 4),
                Row(
                  children: [
                    if (type.isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: kSurface,
                          borderRadius:
                              BorderRadius.circular(4),
                        ),
                        child: Text(type,
                            style: const TextStyle(
                                fontSize: 10,
                                color: kTextSecondary)),
                      ),
                    if (capacity != null) ...[
                      const SizedBox(width: 8),
                      Row(
                        children: [
                          const Icon(Icons.people_outline,
                              size: 12,
                              color: kTextSecondary),
                          const SizedBox(width: 3),
                          Text('Cap: $capacity',
                              style: const TextStyle(
                                  fontSize: 11,
                                  color: kTextSecondary)),
                        ],
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(
                horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: isAvailable
                  ? const Color(0xFF10B981).withValues(alpha: 0.1)
                  : kSurface,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(
              isAvailable ? 'Available' : 'Unavailable',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: isAvailable
                    ? const Color(0xFF10B981)
                    : kTextSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
