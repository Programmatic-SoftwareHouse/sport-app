import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

// ─── Providers ────────────────────────────────────────────────────────────────

final _membersProvider =
    FutureProvider.autoDispose.family<List<Map>, String>((ref, clubId) async {
  final res = await apiClient.get(
    Endpoints.members.byClub(clubId),
  );
  final data = res.data;
  if (data is List) return data.map((e) => e as Map).toList();
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d.map((e) => e as Map).toList();
    if (d is Map) {
      final nested = d['items'] ?? d['members'] ?? d['data'];
      if (nested is List) return nested.map((e) => e as Map).toList();
    }
    final members = data['members'];
    if (members is List) return members.map((e) => e as Map).toList();
  }
  return [];
});

final _clubDetailProvider =
    FutureProvider.autoDispose.family<Map, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.clubs.byId(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is Map) return d;
  }
  return {};
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

const _filterAll = 'all';
const _filterPending = 'pending';
const _filterApproved = 'approved';
const _filterRejected = 'rejected';

String _resolveName(Map member) {
  final nested = member['user'] as Map?;
  final source = nested ?? member;
  final direct = source['name']?.toString() ??
      source['displayName']?.toString() ??
      source['fullName']?.toString() ??
      source['userName']?.toString();
  if (direct != null && direct.isNotEmpty) return direct;
  final first = source['firstName']?.toString() ?? '';
  final last = source['lastName']?.toString() ?? '';
  final combined = '$first $last'.trim();
  if (combined.isNotEmpty) return combined;
  return 'Member';
}

String _resolveEmail(Map member) {
  final nested = member['user'] as Map?;
  final source = nested ?? member;
  return source['email']?.toString() ?? member['email']?.toString() ?? '';
}

String _resolveUserId(Map member) {
  return member['userId']?.toString() ??
      (member['user'] as Map?)?['id']?.toString() ??
      member['id']?.toString() ??
      '';
}

String _resolveStatus(Map member) {
  return member['membershipStatus']?.toString() ??
      member['status']?.toString() ??
      'Unknown';
}

bool _isPending(String status) {
  final s = status.trim().toLowerCase();
  return s.contains('pending') || s.contains('request');
}

bool _isApproved(String status) {
  final s = status.trim().toLowerCase();
  return s.contains('approved') || s.contains('active');
}

bool _isRejected(String status) {
  final s = status.trim().toLowerCase();
  return s.contains('rejected') || s.contains('blocked');
}

String _getInitials(String name) {
  final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty);
  if (parts.length >= 2) {
    return (parts.first[0] + parts.skip(1).first[0]).toUpperCase();
  }
  return name.substring(0, name.length.clamp(0, 2)).toUpperCase().isEmpty
      ? '?'
      : name.substring(0, name.length.clamp(0, 2)).toUpperCase();
}

// ─── Status badge ─────────────────────────────────────────────────────────────

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.status});
  final String status;

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    final s = status.trim().toLowerCase();
    if (_isPending(s)) {
      bg = const Color(0xFFFFF8E1);
      fg = const Color(0xFF9A6A12);
    } else if (_isApproved(s)) {
      bg = const Color(0xFFE8F5E9);
      fg = const Color(0xFF2E7D32);
    } else if (_isRejected(s)) {
      bg = const Color(0xFFFFEBEE);
      fg = const Color(0xFFC62828);
    } else {
      bg = kSurface;
      fg = kTextSecondary;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        status,
        style: TextStyle(
            fontSize: 11, fontWeight: FontWeight.w600, color: fg),
      ),
    );
  }
}

// ─── Status filter tabs ───────────────────────────────────────────────────────

class _StatusTabs extends StatelessWidget {
  const _StatusTabs({
    required this.selected,
    required this.counts,
    required this.onChanged,
  });
  final String selected;
  final Map<String, int> counts;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final tabs = [
      (_filterAll, 'All'),
      (_filterPending, 'Pending'),
      (_filterApproved, 'Approved'),
      (_filterRejected, 'Rejected'),
    ];
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: tabs.map((t) {
          final isActive = selected == t.$1;
          final count = counts[t.$1] ?? 0;
          return Padding(
            padding: const EdgeInsets.only(right: 6),
            child: GestureDetector(
              onTap: () => onChanged(t.$1),
              child: Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 12, vertical: 7),
                decoration: BoxDecoration(
                  color: isActive ? kNavyDark : kCard,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: isActive ? kNavyDark : kBorder,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      t.$2,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: isActive ? Colors.white : kTextSecondary,
                      ),
                    ),
                    if (count > 0) ...[
                      const SizedBox(width: 5),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 5, vertical: 1),
                        decoration: BoxDecoration(
                          color: isActive
                              ? Colors.white.withValues(alpha: 0.2)
                              : kSurface,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          '$count',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: isActive
                                ? Colors.white
                                : kTextSecondary,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

// ─── Invite modal ─────────────────────────────────────────────────────────────

class _InviteModal extends ConsumerStatefulWidget {
  const _InviteModal({
    required this.clubId,
    required this.inviteCode,
    required this.onInviteCodeUpdated,
  });
  final String clubId;
  final String inviteCode;
  final ValueChanged<String> onInviteCodeUpdated;

  @override
  ConsumerState<_InviteModal> createState() => _InviteModalState();
}

class _InviteModalState extends ConsumerState<_InviteModal>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  bool _isRegenerating = false;
  bool _isSendingInvite = false;
  bool _codeCopied = false;

  final _emailController = TextEditingController();
  final _firstNameController = TextEditingController();
  final _lastNameController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    _emailController.dispose();
    _firstNameController.dispose();
    _lastNameController.dispose();
    super.dispose();
  }

  Future<void> _regenerateCode() async {
    setState(() => _isRegenerating = true);
    try {
      final res = await apiClient.post(
          Endpoints.clubs.regenerateInvite(widget.clubId));
      final newCode =
          (res.data as Map?)?['data']?['inviteCode']?.toString() ?? '';
      if (newCode.isNotEmpty) widget.onInviteCodeUpdated(newCode);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Invite code regenerated')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to regenerate code')),
        );
      }
    } finally {
      if (mounted) setState(() => _isRegenerating = false);
    }
  }

  Future<void> _sendInvite() async {
    final email = _emailController.text.trim();
    final firstName = _firstNameController.text.trim();
    final lastName = _lastNameController.text.trim();
    if (email.isEmpty || firstName.isEmpty || lastName.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Fill in all fields')),
      );
      return;
    }
    setState(() => _isSendingInvite = true);
    try {
      await apiClient.post(
        Endpoints.clubs.inviteByEmail(widget.clubId),
        data: {
          'email': email,
          'firstName': firstName,
          'lastName': lastName,
        },
      );
      _emailController.clear();
      _firstNameController.clear();
      _lastNameController.clear();
      if (mounted) {
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Invitation sent')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to send invite')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSendingInvite = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Text('Add Member',
                      style: TextStyle(
                          fontSize: 18, fontWeight: FontWeight.w700)),
                  const Spacer(),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              const Text('Invite someone to join your club.',
                  style: TextStyle(fontSize: 13, color: kTextSecondary)),
              const SizedBox(height: 16),
              Container(
                decoration: BoxDecoration(
                  color: kSurface,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: kBorder),
                ),
                padding: const EdgeInsets.all(4),
                child: TabBar(
                  controller: _tabController,
                  indicator: BoxDecoration(
                    color: kCard,
                    borderRadius: BorderRadius.circular(8),
                    boxShadow: [
                      BoxShadow(
                          color: Colors.black.withValues(alpha: 0.06),
                          blurRadius: 4),
                    ],
                  ),
                  dividerColor: Colors.transparent,
                  labelColor: kTextPrimary,
                  unselectedLabelColor: kTextSecondary,
                  labelStyle: const TextStyle(
                      fontSize: 13, fontWeight: FontWeight.w600),
                  tabs: const [
                    Tab(text: 'Invite by email'),
                    Tab(text: 'Share invite code'),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              SizedBox(
                height: 220,
                child: TabBarView(
                  controller: _tabController,
                  children: [
                    _EmailInviteTab(
                      emailController: _emailController,
                      firstNameController: _firstNameController,
                      lastNameController: _lastNameController,
                      isSending: _isSendingInvite,
                      onSend: _sendInvite,
                      onCancel: () => Navigator.pop(context),
                    ),
                    _CodeTab(
                      inviteCode: widget.inviteCode,
                      isRegenerating: _isRegenerating,
                      codeCopied: _codeCopied,
                      onCopy: () {
                        Clipboard.setData(
                            ClipboardData(text: widget.inviteCode));
                        setState(() => _codeCopied = true);
                        Future.delayed(const Duration(seconds: 2),
                            () { if (mounted) setState(() => _codeCopied = false); });
                      },
                      onRegenerate: _regenerateCode,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmailInviteTab extends StatelessWidget {
  const _EmailInviteTab({
    required this.emailController,
    required this.firstNameController,
    required this.lastNameController,
    required this.isSending,
    required this.onSend,
    required this.onCancel,
  });
  final TextEditingController emailController;
  final TextEditingController firstNameController;
  final TextEditingController lastNameController;
  final bool isSending;
  final VoidCallback onSend;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: firstNameController,
                decoration: _inputDecoration('First name'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: TextField(
                controller: lastNameController,
                decoration: _inputDecoration('Last name'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        TextField(
          controller: emailController,
          keyboardType: TextInputType.emailAddress,
          decoration: _inputDecoration('Email address'),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: onCancel,
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10)),
                ),
                child: const Text('Cancel'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ElevatedButton(
                onPressed: isSending ? null : onSend,
                style: ElevatedButton.styleFrom(
                  backgroundColor: kPrimary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10)),
                ),
                child: isSending
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation(Colors.white)),
                      )
                    : const Text('Send invite'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  InputDecoration _inputDecoration(String hint) => InputDecoration(
        hintText: hint,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: kBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: kBorder),
        ),
      );
}

class _CodeTab extends StatelessWidget {
  const _CodeTab({
    required this.inviteCode,
    required this.isRegenerating,
    required this.codeCopied,
    required this.onCopy,
    required this.onRegenerate,
  });
  final String inviteCode;
  final bool isRegenerating;
  final bool codeCopied;
  final VoidCallback onCopy;
  final VoidCallback onRegenerate;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        const Text(
          'Share this code with anyone you want to invite. They can use it to join the club.',
          style: TextStyle(fontSize: 13, color: kTextSecondary),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 16, vertical: 14),
                decoration: BoxDecoration(
                  color: kSurface,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: kBorder),
                ),
                child: Text(
                  inviteCode.isNotEmpty ? inviteCode : '─ ─ ─ ─ ─ ─',
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 3,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            GestureDetector(
              onTap: onCopy,
              child: Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: kSurface,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: kBorder),
                ),
                child: Icon(
                  codeCopied ? Icons.check : Icons.copy,
                  size: 18,
                  color: codeCopied
                      ? const Color(0xFF2E7D32)
                      : kTextSecondary,
                ),
              ),
            ),
          ],
        ),
        const Spacer(),
        Row(
          children: [
            Expanded(
              child: Text(
                'Regenerating creates a new code and invalidates the old one.',
                style: TextStyle(
                    fontSize: 11,
                    color: kTextSecondary.withValues(alpha: 0.7)),
              ),
            ),
            const SizedBox(width: 8),
            TextButton.icon(
              onPressed: isRegenerating ? null : onRegenerate,
              icon: isRegenerating
                  ? const SizedBox(
                      width: 13,
                      height: 13,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.refresh, size: 14),
              label: const Text('Regenerate', style: TextStyle(fontSize: 13)),
            ),
          ],
        ),
      ],
    );
  }
}

// ─── Member row ───────────────────────────────────────────────────────────────

class _MemberRow extends StatelessWidget {
  const _MemberRow({
    required this.member,
    required this.isApprovingThis,
    required this.isRejectingThis,
    required this.isRemovingThis,
    required this.onApprove,
    required this.onReject,
    required this.onRemove,
  });
  final Map member;
  final bool isApprovingThis;
  final bool isRejectingThis;
  final bool isRemovingThis;
  final VoidCallback onApprove;
  final VoidCallback onReject;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final name = _resolveName(member);
    final email = _resolveEmail(member);
    final status = _resolveStatus(member);
    final initials = _getInitials(name);
    final isPending = _isPending(status);
    final isBusy = isApprovingThis || isRejectingThis || isRemovingThis;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: kNavyDark,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Center(
              child: Text(
                initials,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        name,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: kTextPrimary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 8),
                    _StatusBadge(status: status),
                  ],
                ),
                if (email.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    email,
                    style: const TextStyle(
                        fontSize: 12, color: kTextSecondary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (isPending)
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                _ActionButton(
                  label: isApprovingThis ? '...' : 'Approve',
                  color: const Color(0xFF2E7D32),
                  bgColor: const Color(0xFFE8F5E9),
                  onTap: isBusy ? null : onApprove,
                ),
                const SizedBox(width: 6),
                _ActionButton(
                  label: isRejectingThis ? '...' : 'Reject',
                  color: const Color(0xFFC62828),
                  bgColor: const Color(0xFFFFEBEE),
                  onTap: isBusy ? null : onReject,
                ),
              ],
            )
          else
            PopupMenuButton<String>(
              icon: const Icon(Icons.more_vert,
                  size: 18, color: kTextSecondary),
              onSelected: (v) {
                if (v == 'remove') onRemove();
              },
              itemBuilder: (_) => [
                const PopupMenuItem(
                  value: 'remove',
                  child: Row(
                    children: [
                      Icon(Icons.person_remove,
                          size: 16, color: Colors.red),
                      SizedBox(width: 8),
                      Text('Remove member',
                          style: TextStyle(color: Colors.red)),
                    ],
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.label,
    required this.color,
    required this.bgColor,
    required this.onTap,
  });
  final String label;
  final Color color;
  final Color bgColor;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(7),
        ),
        child: Text(
          label,
          style: TextStyle(
              fontSize: 12, fontWeight: FontWeight.w600, color: color),
        ),
      ),
    );
  }
}

// ─── Main page ────────────────────────────────────────────────────────────────

class ClubMembersPage extends ConsumerStatefulWidget {
  const ClubMembersPage({super.key});

  @override
  ConsumerState<ClubMembersPage> createState() => _ClubMembersPageState();
}

class _ClubMembersPageState extends ConsumerState<ClubMembersPage> {
  String _search = '';
  String _statusFilter = _filterAll;
  String _inviteCode = '';
  String? _approvingId;
  String? _rejectingId;
  String? _removingId;

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Members'),
        actions: [
          if (clubId != null)
            IconButton(
              icon: const Icon(Icons.person_add_outlined),
              tooltip: 'Add member',
              onPressed: () => _showInviteModal(context, clubId),
            ),
        ],
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.people_outline,
              title: 'No club configured',
              subtitle: 'Set a CLUB_ID in the app configuration.',
            )
          : _buildBody(clubId),
    );
  }

  Widget _buildBody(String clubId) {
    final membersAsync = ref.watch(_membersProvider(clubId));

    // Load invite code from club details once
    ref.listen(_clubDetailProvider(clubId), (_, next) {
      next.whenData((club) {
        final code = club['inviteCode']?.toString() ?? '';
        if (code.isNotEmpty && _inviteCode.isEmpty) {
          setState(() => _inviteCode = code);
        }
      });
    });

    return membersAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 8, itemHeight: 72),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load members',
        onRetry: () => ref.invalidate(_membersProvider(clubId)),
      ),
      data: (members) {
        final counts = {
          _filterAll: members.length,
          _filterPending: members
              .where((m) => _isPending(_resolveStatus(m)))
              .length,
          _filterApproved: members
              .where((m) => _isApproved(_resolveStatus(m)))
              .length,
          _filterRejected: members
              .where((m) => _isRejected(_resolveStatus(m)))
              .length,
        };

        List<Map> filtered = members;
        if (_statusFilter == _filterPending) {
          filtered = members
              .where((m) => _isPending(_resolveStatus(m)))
              .toList();
        } else if (_statusFilter == _filterApproved) {
          filtered = members
              .where((m) => _isApproved(_resolveStatus(m)))
              .toList();
        } else if (_statusFilter == _filterRejected) {
          filtered = members
              .where((m) => _isRejected(_resolveStatus(m)))
              .toList();
        }

        if (_statusFilter == _filterAll) {
          filtered = [
            ...filtered
                .where((m) => _isPending(_resolveStatus(m))),
            ...filtered
                .where((m) => !_isPending(_resolveStatus(m))),
          ];
        }

        if (_search.isNotEmpty) {
          final q = _search.toLowerCase();
          filtered = filtered.where((m) {
            final name = _resolveName(m).toLowerCase();
            final email = _resolveEmail(m).toLowerCase();
            return name.contains(q) || email.contains(q);
          }).toList();
        }

        return Column(
          children: [
            // Header stats
            Container(
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [kNavyDark, kNavyMid],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Club Members',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Text(
                              '${members.length} member${members.length != 1 ? 's' : ''}',
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.7),
                                fontSize: 13,
                              ),
                            ),
                            if ((counts[_filterPending] ?? 0) > 0) ...[
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color:
                                      Colors.white.withValues(alpha: 0.15),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  '${counts[_filterPending]} pending',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  ),
                  GestureDetector(
                    onTap: () => _showInviteModal(context, clubId),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.person_add,
                              size: 14, color: kNavyDark),
                          const SizedBox(width: 6),
                          Text(
                            'Add member',
                            style: TextStyle(
                              color: kNavyDark,
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Status filter tabs
            _StatusTabs(
              selected: _statusFilter,
              counts: counts,
              onChanged: (v) => setState(() => _statusFilter = v),
            ),
            const SizedBox(height: 12),

            // Search
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: TextField(
                onChanged: (v) => setState(() => _search = v),
                decoration: InputDecoration(
                  hintText: 'Search members...',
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
            const SizedBox(height: 12),

            // List
            Expanded(
              child: filtered.isEmpty
                  ? EmptyStateWidget(
                      icon: Icons.person_search_outlined,
                      title: _search.isNotEmpty
                          ? 'No results'
                          : 'No members',
                      subtitle: _search.isNotEmpty
                          ? 'Try a different name or email.'
                          : 'Members who join will appear here.',
                    )
                  : Container(
                      margin: const EdgeInsets.symmetric(horizontal: 16),
                      decoration: BoxDecoration(
                        color: kCard,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: kBorder),
                      ),
                      child: ListView.separated(
                        padding: EdgeInsets.zero,
                        itemCount: filtered.length,
                        separatorBuilder: (_, __) =>
                            const Divider(height: 1, indent: 68),
                        itemBuilder: (_, i) {
                          final m = filtered[i];
                          final userId = _resolveUserId(m);
                          return _MemberRow(
                            member: m,
                            isApprovingThis: _approvingId == userId,
                            isRejectingThis: _rejectingId == userId,
                            isRemovingThis: _removingId == userId,
                            onApprove: () =>
                                _approveMember(clubId, userId),
                            onReject: () =>
                                _confirmReject(context, clubId, userId,
                                    _resolveName(m)),
                            onRemove: () =>
                                _confirmRemove(context, clubId, userId,
                                    _resolveName(m)),
                          );
                        },
                      ),
                    ),
            ),
          ],
        );
      },
    );
  }

  Future<void> _approveMember(String clubId, String userId) async {
    setState(() => _approvingId = userId);
    try {
      await apiClient.post(Endpoints.members.approveMembers(clubId, userId));
      ref.invalidate(_membersProvider(clubId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Member approved')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to approve member')),
        );
      }
    } finally {
      if (mounted) setState(() => _approvingId = null);
    }
  }

  void _confirmReject(
      BuildContext context, String clubId, String userId, String name) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Reject membership request'),
        content: Text("Reject $name's request to join the club?"),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              _rejectMember(clubId, userId);
            },
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Reject'),
          ),
        ],
      ),
    );
  }

  Future<void> _rejectMember(String clubId, String userId) async {
    setState(() => _rejectingId = userId);
    try {
      await apiClient.post(Endpoints.members.rejectMember(clubId, userId));
      ref.invalidate(_membersProvider(clubId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Member rejected')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to reject member')),
        );
      }
    } finally {
      if (mounted) setState(() => _rejectingId = null);
    }
  }

  void _confirmRemove(
      BuildContext context, String clubId, String userId, String name) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Remove member'),
        content: Text(
            'Remove $name from the club? This action cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              _removeMember(clubId, userId);
            },
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
  }

  Future<void> _removeMember(String clubId, String userId) async {
    setState(() => _removingId = userId);
    try {
      await apiClient
          .delete(Endpoints.members.memberByUserId(clubId, userId));
      ref.invalidate(_membersProvider(clubId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Member removed')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to remove member')),
        );
      }
    } finally {
      if (mounted) setState(() => _removingId = null);
    }
  }

  void _showInviteModal(BuildContext context, String clubId) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _InviteModal(
        clubId: clubId,
        inviteCode: _inviteCode,
        onInviteCodeUpdated: (code) {
          setState(() => _inviteCode = code);
        },
      ),
    );
  }
}
