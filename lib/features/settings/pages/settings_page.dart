import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

// ─── Section type ─────────────────────────────────────────────────────────────

enum _Section { club, general, members, appearance }

extension _SectionLabel on _Section {
  String get label {
    switch (this) {
      case _Section.club:
        return 'Club';
      case _Section.general:
        return 'General';
      case _Section.members:
        return 'Members';
      case _Section.appearance:
        return 'Appearance';
    }
  }

  IconData get icon {
    switch (this) {
      case _Section.club:
        return Icons.business_outlined;
      case _Section.general:
        return Icons.settings_outlined;
      case _Section.members:
        return Icons.people_outline;
      case _Section.appearance:
        return Icons.palette_outlined;
    }
  }
}

// ─── Providers ────────────────────────────────────────────────────────────────

final _clubDetailSettingsProvider =
    FutureProvider.autoDispose.family<Map, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.clubs.byId(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is Map) return d;
  }
  return {};
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

String _getInitials(String name) {
  final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
  if (parts.length >= 2) {
    return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
  }
  return name.substring(0, name.length.clamp(0, 2)).toUpperCase().isEmpty
      ? '?'
      : name.substring(0, name.length.clamp(0, 2)).toUpperCase();
}

// ─── Section nav pill ─────────────────────────────────────────────────────────

class _SectionNav extends StatelessWidget {
  const _SectionNav({
    required this.active,
    required this.onChanged,
  });
  final _Section active;
  final ValueChanged<_Section> onChanged;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: _Section.values.map((s) {
          final isActive = s == active;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: GestureDetector(
              onTap: () => onChanged(s),
              child: Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 14, vertical: 9),
                decoration: BoxDecoration(
                  color: isActive ? kNavyDark : kCard,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                      color: isActive ? kNavyDark : kBorder),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(s.icon,
                        size: 15,
                        color: isActive ? Colors.white : kTextSecondary),
                    const SizedBox(width: 6),
                    Text(
                      s.label,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: isActive ? Colors.white : kTextSecondary,
                      ),
                    ),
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

// ─── Club section ─────────────────────────────────────────────────────────────

class _ClubSection extends ConsumerStatefulWidget {
  const _ClubSection({required this.clubId});
  final String clubId;

  @override
  ConsumerState<_ClubSection> createState() => _ClubSectionState();
}

class _ClubSectionState extends ConsumerState<_ClubSection> {
  String? _deletingSportId;
  final bool _isAddingSport = false;

  @override
  Widget build(BuildContext context) {
    final clubAsync = ref.watch(_clubDetailSettingsProvider(widget.clubId));

    return clubAsync.when(
      loading: () => const ShimmerList(count: 4, itemHeight: 80),
      error: (_, __) => const ErrorWidget2(message: 'Failed to load club'),
      data: (club) {
        if (club.isEmpty) {
          return const EmptyStateWidget(
            icon: Icons.business_outlined,
            title: 'Club not found',
          );
        }
        final name = club['name']?.toString() ?? 'Club';
        final description = club['description']?.toString() ?? '';
        final inviteCode = club['inviteCode']?.toString() ?? '';
        final sports = (club['sports'] as List? ?? [])
            .map((s) => s as Map)
            .toList();
        final totalMembers = sports.fold<int>(
            0, (s, sport) => s + ((sport['members'] as List?)?.length ?? 0));
        final totalGroups = sports.fold<int>(
            0, (s, sport) => s + ((sport['groups'] as List?)?.length ?? 0));
        final totalRoles = sports.fold<int>(
            0, (s, sport) => s + ((sport['roles'] as List?)?.length ?? 0));

        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // Hero card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [kNavyDark, kNavyMid, kNavyLight],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 52,
                        height: 52,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Center(
                          child: Text(
                            _getInitials(name),
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 18,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              name,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            if (description.isNotEmpty) ...[
                              const SizedBox(height: 4),
                              Text(
                                description,
                                style: TextStyle(
                                  color: Colors.white.withValues(alpha: 0.6),
                                  fontSize: 12,
                                ),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                            if (inviteCode.isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text(
                                '#$inviteCode',
                                style: TextStyle(
                                  color: Colors.white.withValues(alpha: 0.4),
                                  fontSize: 11,
                                  fontFamily: 'monospace',
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  const Divider(color: Colors.white24),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      _StatItem(
                          value: '${sports.length}',
                          label: 'Sports'),
                      _StatItem(
                          value: '$totalMembers',
                          label: 'Members'),
                      _StatItem(
                          value: '$totalGroups',
                          label: 'Groups'),
                      _StatItem(
                          value: '$totalRoles',
                          label: 'Roles'),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Sports list
            Row(
              children: [
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Sports',
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w700)),
                      Text('Manage sports in this club.',
                          style: TextStyle(
                              fontSize: 12, color: kTextSecondary)),
                    ],
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: _isAddingSport
                      ? null
                      : () => _showAddSportSheet(context),
                  icon: const Icon(Icons.add, size: 16),
                  label: const Text('Add sport'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: kPrimary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 14, vertical: 10),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10)),
                    textStyle: const TextStyle(
                        fontSize: 13, fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            if (sports.isEmpty)
              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: kCard,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: kBorder),
                ),
                child: const Center(
                  child: Text(
                    'No sports yet. Add the first one.',
                    style: TextStyle(color: kTextSecondary, fontSize: 13),
                  ),
                ),
              )
            else
              ...sports.map((sport) {
                final sportId = sport['id']?.toString() ?? '';
                final sportName = sport['name']?.toString() ?? 'Sport';
                final sportDesc =
                    sport['description']?.toString() ?? '';
                final isActive = sport['isActive'] as bool? ?? true;
                final members =
                    (sport['members'] as List?)?.length ?? 0;
                final groups =
                    (sport['groups'] as List?)?.length ?? 0;
                final roles =
                    (sport['roles'] as List?)?.length ?? 0;

                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: kCard,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: kBorder),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 38,
                          height: 38,
                          decoration: BoxDecoration(
                            color: isActive ? kNavyDark : kSurface,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Center(
                            child: Text(
                              _getInitials(sportName),
                              style: TextStyle(
                                color: isActive
                                    ? Colors.white
                                    : kTextSecondary,
                                fontWeight: FontWeight.w700,
                                fontSize: 12,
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
                                  Text(
                                    sportName,
                                    style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600),
                                  ),
                                  const SizedBox(width: 6),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: isActive
                                          ? const Color(0xFFE8F5E9)
                                          : kSurface,
                                      borderRadius:
                                          BorderRadius.circular(4),
                                    ),
                                    child: Text(
                                      isActive ? 'Active' : 'Inactive',
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w600,
                                        color: isActive
                                            ? const Color(0xFF2E7D32)
                                            : kTextSecondary,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              if (sportDesc.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  sportDesc,
                                  style: const TextStyle(
                                      fontSize: 11,
                                      color: kTextSecondary),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  _SportStat(
                                      value: '$members',
                                      label: 'members'),
                                  const SizedBox(width: 10),
                                  _SportStat(
                                      value: '$roles',
                                      label: 'roles'),
                                  const SizedBox(width: 10),
                                  _SportStat(
                                      value: '$groups',
                                      label: 'groups'),
                                ],
                              ),
                            ],
                          ),
                        ),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _SmallIconBtn(
                              icon: Icons.edit_outlined,
                              onTap: () =>
                                  _showEditSportSheet(context, sport),
                            ),
                            const SizedBox(width: 4),
                            _SmallIconBtn(
                              icon: Icons.delete_outline,
                              color: Colors.red,
                              isLoading: _deletingSportId == sportId,
                              onTap: _deletingSportId == sportId
                                  ? null
                                  : () => _confirmDeleteSport(
                                      context, sportId, sportName),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }),
          ],
        );
      },
    );
  }

  Future<void> _showAddSportSheet(BuildContext context) async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _SportFormSheet(clubId: widget.clubId),
    );
    if (result == true) {
      ref.invalidate(_clubDetailSettingsProvider(widget.clubId));
    }
  }

  Future<void> _showEditSportSheet(BuildContext context, Map sport) async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) =>
          _SportFormSheet(clubId: widget.clubId, sport: sport),
    );
    if (result == true) {
      ref.invalidate(_clubDetailSettingsProvider(widget.clubId));
    }
  }

  void _confirmDeleteSport(
      BuildContext context, String sportId, String name) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Delete sport'),
        content: Text(
            'Delete "$name"? This cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              _deleteSport(sportId);
            },
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }

  Future<void> _deleteSport(String sportId) async {
    setState(() => _deletingSportId = sportId);
    try {
      await apiClient.delete(Endpoints.sports.byId(sportId));
      ref.invalidate(_clubDetailSettingsProvider(widget.clubId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Sport deleted')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to delete sport')),
        );
      }
    } finally {
      if (mounted) setState(() => _deletingSportId = null);
    }
  }
}

class _StatItem extends StatelessWidget {
  const _StatItem({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.5),
              fontSize: 11,
            ),
          ),
        ],
      ),
    );
  }
}

class _SportStat extends StatelessWidget {
  const _SportStat({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(value,
            style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: kTextPrimary)),
        const SizedBox(width: 2),
        Text(label,
            style: const TextStyle(fontSize: 12, color: kTextSecondary)),
      ],
    );
  }
}

class _SmallIconBtn extends StatelessWidget {
  const _SmallIconBtn({
    required this.icon,
    required this.onTap,
    this.color,
    this.isLoading = false,
  });
  final IconData icon;
  final VoidCallback? onTap;
  final Color? color;
  final bool isLoading;

  @override
  Widget build(BuildContext context) {
    final c = color ?? kTextSecondary;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 32,
        height: 32,
        decoration: BoxDecoration(
          color: c.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: isLoading
            ? Center(
                child: SizedBox(
                  width: 14,
                  height: 14,
                  child: CircularProgressIndicator(
                      strokeWidth: 2,
                      valueColor: AlwaysStoppedAnimation(c)),
                ),
              )
            : Icon(icon, size: 15, color: c),
      ),
    );
  }
}

// ─── Sport form sheet ─────────────────────────────────────────────────────────

class _SportFormSheet extends ConsumerStatefulWidget {
  const _SportFormSheet({required this.clubId, this.sport});
  final String clubId;
  final Map? sport;

  @override
  ConsumerState<_SportFormSheet> createState() => _SportFormSheetState();
}

class _SportFormSheetState extends ConsumerState<_SportFormSheet> {
  late final TextEditingController _nameController;
  late final TextEditingController _descController;
  late final TextEditingController _typeController;
  late bool _isActive;
  bool _isSaving = false;

  bool get _isEdit => widget.sport != null;

  @override
  void initState() {
    super.initState();
    _nameController =
        TextEditingController(text: widget.sport?['name']?.toString() ?? '');
    _descController = TextEditingController(
        text: widget.sport?['description']?.toString() ?? '');
    _typeController = TextEditingController(
        text: widget.sport?['type']?.toString() ?? 'Soccer');
    _isActive = widget.sport?['isActive'] as bool? ?? true;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _descController.dispose();
    _typeController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _nameController.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sport name is required')),
      );
      return;
    }
    setState(() => _isSaving = true);
    try {
      if (_isEdit) {
        final id = widget.sport!['id']?.toString() ?? '';
        await apiClient.put(Endpoints.sports.byId(id), data: {
          'name': name,
          'description': _descController.text.trim(),
          'type': _typeController.text.trim(),
          'isActive': _isActive,
        });
      } else {
        await apiClient.post(Endpoints.sports.list, data: {
          'name': name,
          'description': _descController.text.trim(),
          'type': _typeController.text.trim(),
          'clubId': widget.clubId,
        });
      }
      if (mounted) Navigator.pop(context, true);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(_isEdit
                  ? 'Failed to update sport'
                  : 'Failed to create sport')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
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
                  Text(
                    _isEdit ? 'Edit Sport' : 'Add Sport',
                    style: const TextStyle(
                        fontSize: 18, fontWeight: FontWeight.w700),
                  ),
                  const Spacer(),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              _label('Name'),
              const SizedBox(height: 6),
              TextField(
                controller: _nameController,
                autofocus: true,
                decoration: _inputDecoration('e.g. Football'),
              ),
              const SizedBox(height: 12),
              _label('Type'),
              const SizedBox(height: 6),
              TextField(
                controller: _typeController,
                decoration: _inputDecoration('Soccer, Basketball…'),
              ),
              const SizedBox(height: 12),
              _label('Description'),
              const SizedBox(height: 6),
              TextField(
                controller: _descController,
                decoration: _inputDecoration('Short description'),
                maxLines: 2,
              ),
              if (_isEdit) ...[
                const SizedBox(height: 12),
                Row(
                  children: [
                    const Expanded(
                      child: Text('Active',
                          style: TextStyle(
                              fontSize: 14, fontWeight: FontWeight.w500)),
                    ),
                    Switch.adaptive(
                      value: _isActive,
                      onChanged: (v) => setState(() => _isActive = v),
                      activeThumbColor: kPrimary,
                      activeTrackColor: kPrimary.withValues(alpha: 0.4),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(context),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10)),
                      ),
                      child: const Text('Cancel'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _isSaving ? null : _save,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: kPrimary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10)),
                      ),
                      child: _isSaving
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  valueColor: AlwaysStoppedAnimation(
                                      Colors.white)),
                            )
                          : Text(_isEdit ? 'Save changes' : 'Add sport'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _label(String text) => Text(
        text,
        style: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: kTextSecondary),
      );

  InputDecoration _inputDecoration(String hint) => InputDecoration(
        hintText: hint,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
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

// ─── General section ──────────────────────────────────────────────────────────

class _GeneralSection extends StatelessWidget {
  const _GeneralSection();

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _SettingsCard(
          title: 'App Settings',
          children: [
            _SettingsTile(
              icon: Icons.notifications_outlined,
              title: 'Notifications',
              subtitle: 'Manage notification preferences',
              onTap: () {},
            ),
            _SettingsTile(
              icon: Icons.language_outlined,
              title: 'Language',
              subtitle: 'English',
              onTap: () {},
            ),
          ],
        ),
        const SizedBox(height: 16),
        _SettingsCard(
          title: 'Account',
          children: [
            _SettingsTile(
              icon: Icons.security_outlined,
              title: 'Security',
              subtitle: 'Password and authentication',
              onTap: () {},
            ),
            _SettingsTile(
              icon: Icons.privacy_tip_outlined,
              title: 'Privacy',
              subtitle: 'Data and privacy settings',
              onTap: () {},
            ),
          ],
        ),
        const SizedBox(height: 16),
        _SettingsCard(
          title: 'About',
          children: [
            _SettingsTile(
              icon: Icons.info_outlined,
              title: 'App Version',
              subtitle: '1.0.0',
              showArrow: false,
              onTap: () {},
            ),
            _SettingsTile(
              icon: Icons.description_outlined,
              title: 'Terms of Service',
              onTap: () {},
            ),
            _SettingsTile(
              icon: Icons.policy_outlined,
              title: 'Privacy Policy',
              onTap: () {},
            ),
          ],
        ),
      ],
    );
  }
}

// ─── Members section ──────────────────────────────────────────────────────────

class _MembersSection extends ConsumerStatefulWidget {
  const _MembersSection({required this.clubId});
  final String clubId;

  @override
  ConsumerState<_MembersSection> createState() => _MembersSectionState();
}

class _MembersSectionState extends ConsumerState<_MembersSection> {
  String? _generatedCode;
  bool _isRegenerating = false;
  bool _codeCopied = false;
  bool _isSendingInvite = false;

  final _emailController = TextEditingController();
  final _firstNameController = TextEditingController();
  final _lastNameController = TextEditingController();

  @override
  void dispose() {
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
      final code =
          (res.data as Map?)?['data']?['inviteCode']?.toString();
      if (code != null && code.isNotEmpty) {
        setState(() => _generatedCode = code);
      }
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
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Invitation sent')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to send invitation')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSendingInvite = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Invite code card
        _SettingsCard(
          title: 'Invite Code',
          subtitle:
              'Generate a shareable code that members can use to join.',
          trailing: ElevatedButton.icon(
            onPressed: _isRegenerating ? null : _regenerateCode,
            icon: _isRegenerating
                ? const SizedBox(
                    width: 13,
                    height: 13,
                    child: CircularProgressIndicator(
                        strokeWidth: 2,
                        valueColor:
                            AlwaysStoppedAnimation(Colors.white)),
                  )
                : const Icon(Icons.refresh, size: 14),
            label: const Text('Generate'),
            style: ElevatedButton.styleFrom(
              backgroundColor: kPrimary,
              foregroundColor: Colors.white,
              padding:
                  const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8)),
              textStyle: const TextStyle(
                  fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
          children: [
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: kSurface,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: kBorder),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      _generatedCode ?? '─ ─ ─ ─ ─ ─',
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 3,
                      ),
                    ),
                  ),
                  if (_generatedCode != null)
                    GestureDetector(
                      onTap: () {
                        Clipboard.setData(
                            ClipboardData(text: _generatedCode!));
                        setState(() => _codeCopied = true);
                        Future.delayed(const Duration(seconds: 2), () {
                          if (mounted) setState(() => _codeCopied = false);
                        });
                      },
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: kCard,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: kBorder),
                        ),
                        child: Icon(
                          _codeCopied ? Icons.check : Icons.copy,
                          size: 16,
                          color: _codeCopied
                              ? const Color(0xFF2E7D32)
                              : kTextSecondary,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            if (_generatedCode == null)
              const Padding(
                padding: EdgeInsets.only(top: 8),
                child: Text(
                  'Click "Generate" to create an invite code.',
                  style: TextStyle(fontSize: 12, color: kTextSecondary),
                ),
              ),
          ],
        ),
        const SizedBox(height: 16),

        // Invite by email card
        _SettingsCard(
          title: 'Invite by Email',
          subtitle:
              'Send a direct invitation. A pending membership will be created.',
          children: [
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _firstNameController,
                    decoration:
                        _inputDecoration('First name'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: _lastNameController,
                    decoration:
                        _inputDecoration('Last name'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              decoration: _inputDecoration('Email address'),
            ),
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: _isSendingInvite ? null : _sendInvite,
                icon: _isSendingInvite
                    ? const SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor:
                                AlwaysStoppedAnimation(Colors.white)),
                      )
                    : const Icon(Icons.mail_outline, size: 16),
                label: const Text('Send invite'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: kPrimary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 13),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10)),
                  textStyle: const TextStyle(
                      fontSize: 14, fontWeight: FontWeight.w600),
                ),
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

// ─── Appearance section ───────────────────────────────────────────────────────

class _AppearanceSection extends StatelessWidget {
  const _AppearanceSection();

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _SettingsCard(
          title: 'Theme',
          children: [
            _SettingsTile(
              icon: Icons.dark_mode_outlined,
              title: 'Dark Mode',
              subtitle: 'System default',
              showArrow: false,
              onTap: () {},
              trailing: const Text('System',
                  style: TextStyle(fontSize: 13, color: kTextSecondary)),
            ),
          ],
        ),
      ],
    );
  }
}

// ─── Shared components ────────────────────────────────────────────────────────

class _SettingsCard extends StatelessWidget {
  const _SettingsCard({
    required this.title,
    required this.children,
    this.subtitle,
    this.trailing,
  });
  final String title;
  final String? subtitle;
  final Widget? trailing;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title.toUpperCase(),
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: kTextSecondary,
                      letterSpacing: 0.8,
                    ),
                  ),
                  if (subtitle != null) ...[
                    const SizedBox(height: 2),
                    Text(
                      subtitle!,
                      style: const TextStyle(
                          fontSize: 12, color: kTextSecondary),
                    ),
                  ],
                ],
              ),
            ),
            if (trailing != null) trailing!,
          ],
        ),
        const SizedBox(height: 8),
        Container(
          decoration: BoxDecoration(
            color: kCard,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: kBorder),
          ),
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: children,
          ),
        ),
      ],
    );
  }
}

class _SettingsTile extends StatelessWidget {
  const _SettingsTile({
    required this.icon,
    required this.title,
    required this.onTap,
    this.subtitle,
    this.showArrow = true,
    this.trailing,
  });
  final IconData icon;
  final String title;
  final String? subtitle;
  final VoidCallback onTap;
  final bool showArrow;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: kSurface,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, size: 18, color: kTextSecondary),
      ),
      title: Text(
        title,
        style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: kTextPrimary),
      ),
      subtitle: subtitle != null
          ? Text(subtitle!,
              style:
                  const TextStyle(fontSize: 12, color: kTextSecondary))
          : null,
      trailing: trailing ??
          (showArrow
              ? const Icon(Icons.chevron_right,
                  size: 18, color: kTextSecondary)
              : null),
      onTap: onTap,
    );
  }
}

// ─── Main page ────────────────────────────────────────────────────────────────

class SettingsPage extends ConsumerStatefulWidget {
  const SettingsPage({super.key});

  @override
  ConsumerState<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends ConsumerState<SettingsPage> {
  _Section _active = _Section.club;

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Settings'),
      ),
      body: Column(
        children: [
          const SizedBox(height: 8),
          _SectionNav(
            active: _active,
            onChanged: (s) => setState(() => _active = s),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: _buildSection(clubId),
          ),
        ],
      ),
    );
  }

  Widget _buildSection(String? clubId) {
    switch (_active) {
      case _Section.club:
        if (clubId == null) {
          return const EmptyStateWidget(
            icon: Icons.business_outlined,
            title: 'No club configured',
            subtitle: 'Set a CLUB_ID in the app configuration.',
          );
        }
        return _ClubSection(clubId: clubId);
      case _Section.general:
        return const _GeneralSection();
      case _Section.members:
        if (clubId == null) {
          return const EmptyStateWidget(
            icon: Icons.people_outline,
            title: 'No club configured',
          );
        }
        return _MembersSection(clubId: clubId);
      case _Section.appearance:
        return const _AppearanceSection();
    }
  }
}
