import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _chatsProvider =
    FutureProvider.autoDispose.family<List, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.chats.listChannels(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class ChatsPage extends ConsumerWidget {
  const ChatsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Chats'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_outlined),
            onPressed: () {},
          ),
        ],
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.chat_bubble_outline,
              title: 'No club selected',
              subtitle: 'Select a club to view chats.',
            )
          : _ChatsList(clubId: clubId),
      floatingActionButton: FloatingActionButton(
        onPressed: () {},
        backgroundColor: kPrimary,
        child: const Icon(Icons.chat_bubble_outline,
            color: Colors.white),
      ),
    );
  }
}

class _ChatsList extends ConsumerWidget {
  const _ChatsList({required this.clubId});
  final String clubId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final chatsAsync = ref.watch(_chatsProvider(clubId));

    return chatsAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 6, itemHeight: 70),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load chats',
        onRetry: () =>
            ref.invalidate(_chatsProvider(clubId)),
      ),
      data: (chats) {
        if (chats.isEmpty) {
          return const EmptyStateWidget(
            icon: Icons.chat_bubble_outline,
            title: 'No conversations yet',
            subtitle: 'Start a new chat with your teammates.',
          );
        }
        return ListView.separated(
          padding: const EdgeInsets.symmetric(vertical: 8),
          itemCount: chats.length,
          separatorBuilder: (_, __) => const Divider(
              height: 1, indent: 76, endIndent: 16),
          itemBuilder: (_, i) =>
              _ChatTile(chat: chats[i] as Map),
        );
      },
    );
  }
}

class _ChatTile extends StatelessWidget {
  const _ChatTile({required this.chat});
  final Map chat;

  @override
  Widget build(BuildContext context) {
    final name =
        chat['name']?.toString() ?? chat['displayName']?.toString() ?? 'Chat';
    final type = chat['type']?.toString() ?? 'direct';
    final isDirect = type.toLowerCase() == 'direct';
    final unread = chat['unreadCount'] as int? ?? 0;
    final lastMsg = chat['lastMessage']?.toString() ??
        chat['lastMessageContent']?.toString();

    return ListTile(
      contentPadding: const EdgeInsets.symmetric(
          horizontal: 16, vertical: 8),
      leading: CircleAvatar(
        radius: 24,
        backgroundColor:
            isDirect ? kPrimary.withValues(alpha: 0.1) : kSurface,
        child: Icon(
          isDirect ? Icons.person_outline : Icons.group_outlined,
          color: isDirect ? kPrimary : kTextSecondary,
          size: 22,
        ),
      ),
      title: Text(
        name,
        style: const TextStyle(
          fontWeight: FontWeight.w600,
          fontSize: 14,
          color: kTextPrimary,
        ),
      ),
      subtitle: lastMsg != null
          ? Text(
              lastMsg,
              style: const TextStyle(
                  fontSize: 12, color: kTextSecondary),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            )
          : Text(
              isDirect ? 'Direct message' : 'Group chat',
              style: const TextStyle(
                  fontSize: 12, color: kTextSecondary),
            ),
      trailing: unread > 0
          ? Container(
              padding: const EdgeInsets.all(6),
              decoration: const BoxDecoration(
                color: kPrimary,
                shape: BoxShape.circle,
              ),
              child: Text(
                '$unread',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                ),
              ),
            )
          : null,
      onTap: () {},
    );
  }
}
