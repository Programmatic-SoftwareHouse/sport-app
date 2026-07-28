import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _contactsProvider =
    FutureProvider.autoDispose.family<List, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.contacts.byClub(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

class ContactsPage extends ConsumerStatefulWidget {
  const ContactsPage({super.key});

  @override
  ConsumerState<ContactsPage> createState() => _ContactsPageState();
}

class _ContactsPageState extends ConsumerState<ContactsPage> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Contacts'),
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.contacts_outlined,
              title: 'No club configured',
              subtitle: 'Set a CLUB_ID in the app configuration.',
            )
          : _ContactsBody(
              clubId: clubId,
              search: _search,
              onSearchChanged: (v) => setState(() => _search = v),
            ),
    );
  }
}

class _ContactsBody extends ConsumerWidget {
  const _ContactsBody({
    required this.clubId,
    required this.search,
    required this.onSearchChanged,
  });
  final String clubId;
  final String search;
  final ValueChanged<String> onSearchChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final contactsAsync = ref.watch(_contactsProvider(clubId));

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
          child: TextField(
            onChanged: onSearchChanged,
            decoration: InputDecoration(
              hintText: 'Search contacts...',
              prefixIcon: const Icon(Icons.search, size: 20),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: kBorder),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: kBorder),
              ),
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Expanded(
          child: contactsAsync.when(
            loading: () => const Padding(
              padding: EdgeInsets.all(16),
              child: ShimmerList(count: 8, itemHeight: 64),
            ),
            error: (e, _) => ErrorWidget2(
              message: 'Failed to load contacts',
              onRetry: () => ref.invalidate(_contactsProvider(clubId)),
            ),
            data: (contacts) {
              final normalized = contacts.map((c) {
                final raw = c as Map;
                final firstName = raw['firstName']?.toString() ?? '';
                final lastName = raw['lastName']?.toString() ?? '';
                final fullName = [firstName, lastName]
                    .where((p) => p.isNotEmpty)
                    .join(' ');
                return {
                  'id': raw['id'],
                  'name': fullName.isNotEmpty
                      ? fullName
                      : raw['email']?.toString() ?? 'Unknown',
                  'email': raw['email']?.toString() ?? '',
                  'phone': raw['cellPhoneNumber']?.toString() ??
                      raw['phoneNumber']?.toString() ??
                      '',
                };
              }).toList();

              final filtered = search.isEmpty
                  ? normalized
                  : normalized.where((c) {
                      final name =
                          (c['name']?.toString() ?? '').toLowerCase();
                      final email =
                          (c['email']?.toString() ?? '').toLowerCase();
                      final phone =
                          (c['phone']?.toString() ?? '').toLowerCase();
                      final q = search.toLowerCase();
                      return name.contains(q) ||
                          email.contains(q) ||
                          phone.contains(q);
                    }).toList();

              if (filtered.isEmpty) {
                return EmptyStateWidget(
                  icon: Icons.contacts_outlined,
                  title: search.isNotEmpty
                      ? 'No results for "$search"'
                      : 'No contacts yet',
                  subtitle: search.isEmpty
                      ? 'Contacts added to this club will appear here.'
                      : null,
                );
              }

              return ListView.separated(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                itemCount: filtered.length,
                separatorBuilder: (_, __) =>
                    const Divider(height: 1, indent: 68),
                itemBuilder: (_, i) =>
                    _ContactTile(contact: filtered[i]),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _ContactTile extends StatelessWidget {
  const _ContactTile({required this.contact});
  final Map contact;

  @override
  Widget build(BuildContext context) {
    final name = contact['name']?.toString() ?? 'Contact';
    final email = contact['email']?.toString();
    final phone = contact['phone']?.toString();
    final initials = name.trim().isNotEmpty
        ? name.trim().split(' ').map((p) => p.isNotEmpty ? p[0] : '').take(2).join().toUpperCase()
        : '?';

    return ListTile(
      contentPadding:
          const EdgeInsets.symmetric(horizontal: 0, vertical: 6),
      leading: CircleAvatar(
        radius: 22,
        backgroundColor: kPrimary.withValues(alpha: 0.1),
        child: Text(
          initials,
          style: const TextStyle(
              color: kPrimary, fontWeight: FontWeight.w600, fontSize: 13),
        ),
      ),
      title: Text(
        name,
        style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: kTextPrimary),
      ),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (email != null && email.isNotEmpty)
            Text(email,
                style:
                    const TextStyle(fontSize: 12, color: kTextSecondary)),
          if (phone != null && phone.isNotEmpty)
            Text(phone,
                style:
                    const TextStyle(fontSize: 12, color: kTextSecondary)),
        ],
      ),
      trailing: const Icon(Icons.chevron_right,
          size: 18, color: kTextSecondary),
    );
  }
}
