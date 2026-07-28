import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _postsProvider =
    FutureProvider.autoDispose.family<List, String>((ref, clubId) async {
  final res = await apiClient.get(
    Endpoints.clubs.posts(clubId),
    queryParameters: {'page': 1, 'pageSize': 20},
  );
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class PostsPage extends ConsumerWidget {
  const PostsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Posts'),
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.article_outlined,
              title: 'No club selected',
              subtitle: 'Select a club to view posts.',
            )
          : _PostsList(clubId: clubId),
    );
  }
}

class _PostsList extends ConsumerWidget {
  const _PostsList({required this.clubId});
  final String clubId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final postsAsync = ref.watch(_postsProvider(clubId));

    return postsAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 4, itemHeight: 140),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load posts',
        onRetry: () => ref.invalidate(_postsProvider(clubId)),
      ),
      data: (posts) {
        if (posts.isEmpty) {
          return const EmptyStateWidget(
            icon: Icons.article_outlined,
            title: 'No posts yet',
            subtitle: 'Posts will appear here once published.',
          );
        }
        return ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: posts.length,
          separatorBuilder: (_, __) => const SizedBox(height: 14),
          itemBuilder: (_, i) =>
              _PostCard(post: posts[i] as Map),
        );
      },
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
    final author =
        post['authorDisplayName']?.toString() ?? 'Unknown';
    final publishedAt = post['publishedAtUtc']?.toString() ??
        post['publishedAt']?.toString();
    DateTime? date = publishedAt != null
        ? DateTime.tryParse(publishedAt)?.toLocal()
        : null;
    final isSticky = post['isSticky'] == true;
    final scope = post['scope']?.toString();
    final commentCount = post['commentCount'] as int? ?? 0;
    final reactionCount = post['reactionCount'] as int? ?? 0;
    final attachments = post['attachments'] as List? ?? [];

    return Container(
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isSticky ? const Color(0xFFEAB308).withValues(alpha: 0.4) : kBorder,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (isSticky)
            Container(
              height: 3,
              decoration: const BoxDecoration(
                color: Color(0xFFEAB308),
                borderRadius: BorderRadius.vertical(
                    top: Radius.circular(16)),
              ),
            ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    if (scope != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 7, vertical: 3),
                        decoration: BoxDecoration(
                          color: kPrimary.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          scope,
                          style: const TextStyle(
                              fontSize: 10,
                              color: kPrimary,
                              fontWeight: FontWeight.w600),
                        ),
                      ),
                    if (isSticky) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 7, vertical: 3),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFF3DC),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.push_pin,
                                size: 10,
                                color: Color(0xFF9A6A12)),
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
                    ],
                    const Spacer(),
                    if (date != null)
                      Text(
                        DateFormat('MMM d').format(date),
                        style: const TextStyle(
                            fontSize: 11, color: kTextSecondary),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: kTextPrimary,
                  ),
                ),
                if (content.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(
                    content,
                    maxLines: 4,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                        fontSize: 14,
                        color: kTextSecondary,
                        height: 1.5),
                  ),
                ],
                const SizedBox(height: 12),
                Container(
                  height: 1,
                  color: kBorder,
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    CircleAvatar(
                      radius: 13,
                      backgroundColor: kPrimary.withValues(alpha: 0.1),
                      child: Text(
                        author.isNotEmpty
                            ? author[0].toUpperCase()
                            : '?',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: kPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        author,
                        style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                            color: kTextPrimary),
                      ),
                    ),
                    _PostStat(
                        icon: Icons.comment_outlined,
                        count: commentCount),
                    const SizedBox(width: 12),
                    _PostStat(
                        icon: Icons.thumb_up_outlined,
                        count: reactionCount),
                    if (attachments.isNotEmpty) ...[
                      const SizedBox(width: 12),
                      _PostStat(
                          icon: Icons.attach_file,
                          count: attachments.length),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _PostStat extends StatelessWidget {
  const _PostStat({required this.icon, required this.count});
  final IconData icon;
  final int count;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 14, color: kTextSecondary),
        const SizedBox(width: 3),
        Text(
          '$count',
          style: const TextStyle(
              fontSize: 12, color: kTextSecondary),
        ),
      ],
    );
  }
}
