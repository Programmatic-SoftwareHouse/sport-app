import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/features/clubs/models/club_lobby_models.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';
import 'package:nadina/shared/widgets/menu_button.dart';

// ─── Provider ─────────────────────────────────────────────────────────────────

final _lobbyFormsProvider =
    FutureProvider.autoDispose.family<List<LobbyForm>, String>((ref, clubId) {
  return ClubLobbyService.getForms(clubId);
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

String _relativeTime(String? value) {
  if (value == null) return '';
  try {
    final dt = DateTime.parse(value);
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 14) return '${diff.inDays}d ago';
    return '${dt.day} ${_monthName(dt.month)}';
  } catch (_) {
    return '';
  }
}

String _monthName(int month) {
  const names = [
    '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return names[month];
}

// ─── Form card ────────────────────────────────────────────────────────────────

class _FormCard extends StatelessWidget {
  const _FormCard({
    required this.form,
    required this.onEdit,
    required this.onDelete,
    required this.onCopyLink,
    required this.isDeleting,
  });
  final LobbyForm form;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback onCopyLink;
  final bool isDeleting;

  @override
  Widget build(BuildContext context) {
    final title = form.title?.trim().isNotEmpty == true
        ? form.title!.trim()
        : 'Untitled form';
    final description = form.description?.trim() ?? '';
    final category = form.category?.trim() ?? '';
    final isPublished = form.isPublished ?? false;
    final sections = form.sections.length;
    final questionCount = form.questionCount;
    final updated = _relativeTime(form.updatedAt ?? form.createdAt);

    return Container(
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            height: 3,
            color: isPublished
                ? const Color(0xFF66BB6A)
                : const Color(0xFFFFCA28),
          ),
          InkWell(
            onTap: onEdit,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: kTextPrimary),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: isPublished
                              ? const Color(0xFFE8F5E9)
                              : const Color(0xFFFFF8E1),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          isPublished ? 'Published' : 'Draft',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: isPublished
                                ? const Color(0xFF2E7D32)
                                : const Color(0xFF9A6A12),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    children: [
                      if (category.isNotEmpty)
                        Text(category,
                            style: const TextStyle(
                                fontSize: 12,
                                color: kPrimary,
                                fontWeight: FontWeight.w600)),
                      Text('$sections section${sections != 1 ? "s" : ""}',
                          style: const TextStyle(
                              fontSize: 12, color: kTextSecondary)),
                      Text(
                          '$questionCount question${questionCount != 1 ? "s" : ""}',
                          style: const TextStyle(
                              fontSize: 12, color: kTextSecondary)),
                      if (updated.isNotEmpty)
                        Text(updated,
                            style: const TextStyle(
                                fontSize: 12, color: kTextSecondary)),
                    ],
                  ),
                  if (description.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      description,
                      style: const TextStyle(
                          fontSize: 13, color: kTextSecondary),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ],
              ),
            ),
          ),
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
            decoration: const BoxDecoration(
              border: Border(top: BorderSide(color: kBorder)),
              color: kSurface,
            ),
            child: Row(
              children: [
                _BarButton(
                  icon: Icons.link,
                  label: 'Copy link',
                  onTap: onCopyLink,
                ),
                const Spacer(),
                _BarButton(
                  icon: Icons.edit_outlined,
                  label: 'Edit',
                  onTap: onEdit,
                ),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  onPressed: isDeleting ? null : onDelete,
                  icon: isDeleting
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.delete_outline,
                          size: 18, color: Colors.red),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BarButton extends StatelessWidget {
  const _BarButton({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: onTap,
      icon: Icon(icon, size: 15, color: kTextSecondary),
      label: Text(label,
          style: const TextStyle(fontSize: 12, color: kTextSecondary)),
      style: TextButton.styleFrom(
        padding: const EdgeInsets.symmetric(horizontal: 8),
        minimumSize: const Size(0, 36),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
    );
  }
}

// ─── Main page ────────────────────────────────────────────────────────────────

class ClubLobbyPage extends ConsumerStatefulWidget {
  const ClubLobbyPage({super.key});

  @override
  ConsumerState<ClubLobbyPage> createState() => _ClubLobbyPageState();
}

class _ClubLobbyPageState extends ConsumerState<ClubLobbyPage> {
  String _search = '';
  String? _deletingId;

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Lobby'),
        actions: [
          if (clubId != null)
            IconButton(
              icon: const Icon(Icons.add),
              tooltip: 'New form',
              onPressed: () => _openBuilder(clubId),
            ),
        ],
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.list_alt_outlined,
              title: 'No club configured',
              subtitle: 'Set a CLUB_ID in the app configuration.',
            )
          : _buildBody(clubId),
    );
  }

  Widget _buildBody(String clubId) {
    final formsAsync = ref.watch(_lobbyFormsProvider(clubId));

    return formsAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 4, itemHeight: 160),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load lobby forms',
        onRetry: () => ref.invalidate(_lobbyFormsProvider(clubId)),
      ),
      data: (forms) {
        final sorted = [...forms]..sort((a, b) {
            final oa = a.displayOrder ?? 999999;
            final ob = b.displayOrder ?? 999999;
            if (oa != ob) return oa.compareTo(ob);
            return (a.title ?? '').compareTo(b.title ?? '');
          });

        final filtered = _search.isEmpty
            ? sorted
            : sorted.where((f) {
                final q = _search.toLowerCase();
                return (f.title ?? '').toLowerCase().contains(q) ||
                    (f.category ?? '').toLowerCase().contains(q) ||
                    (f.description ?? '').toLowerCase().contains(q);
              }).toList();

        final publishedCount =
            sorted.where((f) => f.isPublished == true).length;
        final draftCount = sorted.length - publishedCount;

        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(_lobbyFormsProvider(clubId)),
          child: Column(
            children: [
              Container(
                margin: const EdgeInsets.all(16),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: kCard,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: kBorder),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Lobby Forms',
                            style: TextStyle(
                                fontSize: 15, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 4),
                          Wrap(
                            spacing: 12,
                            children: [
                              _StatLabel(
                                  value: '${sorted.length}',
                                  label:
                                      'form${sorted.length != 1 ? 's' : ''}'),
                              if (publishedCount > 0)
                                _StatLabel(
                                    value: '$publishedCount',
                                    label: 'published',
                                    color: const Color(0xFF2E7D32)),
                              if (draftCount > 0)
                                _StatLabel(
                                    value: '$draftCount',
                                    label:
                                        'draft${draftCount != 1 ? 's' : ''}',
                                    color: const Color(0xFF9A6A12)),
                            ],
                          ),
                        ],
                      ),
                    ),
                    GestureDetector(
                      onTap: () => _openBuilder(clubId),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: kPrimary,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.add, size: 16, color: Colors.white),
                            SizedBox(width: 6),
                            Text('New form',
                                style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (sorted.length > 3)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                  child: TextField(
                    onChanged: (v) => setState(() => _search = v),
                    decoration: InputDecoration(
                      hintText: 'Search by title, category...',
                      prefixIcon: const Icon(Icons.search, size: 20),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: kBorder),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: kBorder),
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16, vertical: 12),
                    ),
                  ),
                ),
              Expanded(
                child: sorted.isEmpty
                    ? ListView(
                        children: [
                          const SizedBox(height: 40),
                          EmptyStateWidget(
                            icon: Icons.list_alt_outlined,
                            title: 'No forms yet',
                            subtitle:
                                'Create your first registration form to collect responses.',
                            action: ElevatedButton.icon(
                              onPressed: () => _openBuilder(clubId),
                              icon: const Icon(Icons.add, size: 18),
                              label: const Text('Create form'),
                            ),
                          ),
                        ],
                      )
                    : filtered.isEmpty
                        ? ListView(
                            children: [
                              const SizedBox(height: 40),
                              EmptyStateWidget(
                                icon: Icons.search_off,
                                title: 'No results',
                                subtitle: 'No forms match "$_search".',
                              ),
                            ],
                          )
                        : ListView.separated(
                            padding:
                                const EdgeInsets.fromLTRB(16, 0, 16, 24),
                            itemCount: filtered.length,
                            separatorBuilder: (_, __) =>
                                const SizedBox(height: 12),
                            itemBuilder: (_, i) {
                              final form = filtered[i];
                              return _FormCard(
                                form: form,
                                isDeleting: _deletingId == form.id,
                                onEdit: () =>
                                    _openBuilder(clubId, formId: form.id),
                                onCopyLink: () =>
                                    _copyPublicLink(context, clubId, form.id),
                                onDelete: () => _confirmDelete(
                                    context,
                                    clubId,
                                    form.id,
                                    form.title ?? 'this form'),
                              );
                            },
                          ),
              ),
            ],
          ),
        );
      },
    );
  }

  void _copyPublicLink(BuildContext context, String clubId, String formId) {
    final url =
        'https://gateway.nadina.club/public/clubs/$clubId/lobby/forms/$formId';
    Clipboard.setData(ClipboardData(text: url));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Link copied')),
    );
  }

  Future<void> _openBuilder(String clubId, {String? formId}) async {
    final route =
        formId == null ? '/lobby/forms/new' : '/lobby/forms/$formId/edit';
    final result = await context.push<bool>(route);
    if (result == true) {
      ref.invalidate(_lobbyFormsProvider(clubId));
    }
  }

  void _confirmDelete(
      BuildContext context, String clubId, String formId, String title) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Delete form?'),
        content: Text(
            'Delete "$title"? This removes the form and all submissions. This cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              _deleteForm(clubId, formId);
            },
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }

  Future<void> _deleteForm(String clubId, String formId) async {
    setState(() => _deletingId = formId);
    try {
      await ClubLobbyService.deleteForm(clubId, formId);
      ref.invalidate(_lobbyFormsProvider(clubId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Form deleted')),
        );
      }
    } catch (e) {
      if (mounted) {
        final message =
            e is DioException ? getErrorMessage(e, 'Failed to delete form') : 'Failed to delete form';
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(message)),
        );
      }
    } finally {
      if (mounted) setState(() => _deletingId = null);
    }
  }
}

class _StatLabel extends StatelessWidget {
  const _StatLabel({
    required this.value,
    required this.label,
    this.color,
  });
  final String value;
  final String label;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          value,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: color ?? kTextPrimary,
          ),
        ),
        const SizedBox(width: 3),
        Text(
          label,
          style: const TextStyle(fontSize: 13, color: kTextSecondary),
        ),
      ],
    );
  }
}
