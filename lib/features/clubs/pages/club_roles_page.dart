import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

// ─── Provider ─────────────────────────────────────────────────────────────────

final _rolesProvider = FutureProvider.autoDispose<List<Map>>((ref) async {
  final res = await apiClient.get(Endpoints.domainRoles.list);
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d.map((e) => e as Map).toList();
    if (d is Map) {
      final items = d['items'];
      if (items is List) return items.map((e) => e as Map).toList();
    }
  }
  if (data is List) return data.map((e) => e as Map).toList();
  return [];
});

// ─── Role form bottom sheet ────────────────────────────────────────────────────

class _RoleFormSheet extends StatefulWidget {
  const _RoleFormSheet({this.role});
  final Map? role;

  @override
  State<_RoleFormSheet> createState() => _RoleFormSheetState();
}

class _RoleFormSheetState extends State<_RoleFormSheet> {
  late final TextEditingController _nameController;
  late final TextEditingController _descController;
  bool _isSaving = false;

  bool get _isEdit => widget.role != null;

  @override
  void initState() {
    super.initState();
    _nameController =
        TextEditingController(text: widget.role?['name']?.toString() ?? '');
    _descController = TextEditingController(
        text: widget.role?['description']?.toString() ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _descController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _nameController.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Role name is required')),
      );
      return;
    }
    setState(() => _isSaving = true);
    try {
      final payload = {
        'name': name,
        'description': _descController.text.trim(),
      };
      if (_isEdit) {
        final id = widget.role!['id']?.toString() ?? '';
        await apiClient.put(Endpoints.domainRoles.update(id), data: payload);
      } else {
        await apiClient.post(Endpoints.domainRoles.create, data: payload);
      }
      if (mounted) Navigator.pop(context, true);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(
                  _isEdit ? 'Failed to update role' : 'Failed to create role')),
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
                    _isEdit ? 'Edit Role' : 'Create Role',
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
              const Text('Name',
                  style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: kTextSecondary)),
              const SizedBox(height: 6),
              TextField(
                controller: _nameController,
                autofocus: true,
                decoration: _inputDecoration('e.g. Coach, Manager'),
              ),
              const SizedBox(height: 12),
              const Text('Description',
                  style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: kTextSecondary)),
              const SizedBox(height: 6),
              TextField(
                controller: _descController,
                decoration: _inputDecoration('Optional description'),
                maxLines: 2,
              ),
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
                          : Text(_isEdit ? 'Save changes' : 'Create role'),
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

// ─── Role card ────────────────────────────────────────────────────────────────

class _RoleCard extends StatelessWidget {
  const _RoleCard({
    required this.role,
    required this.onEdit,
    required this.onDelete,
    required this.isDeleting,
  });
  final Map role;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final bool isDeleting;

  @override
  Widget build(BuildContext context) {
    final name = role['name']?.toString() ?? 'Role';
    final description = role['description']?.toString() ?? '';
    final isDefault = role['isDefault'] as bool? ?? false;
    final initials = name.isNotEmpty ? name[0].toUpperCase() : '?';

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
                  fontSize: 15,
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
                      name,
                      style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: kTextPrimary),
                    ),
                    if (isDefault) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: kPrimary.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          'Default',
                          style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: kPrimary),
                        ),
                      ),
                    ],
                  ],
                ),
                if (description.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    description,
                    style: const TextStyle(
                        fontSize: 12, color: kTextSecondary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ],
            ),
          ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _SmallButton(
                icon: Icons.edit_outlined,
                onTap: onEdit,
              ),
              const SizedBox(width: 4),
              _SmallButton(
                icon: Icons.delete_outline,
                color: Colors.red,
                onTap: isDeleting ? null : onDelete,
                isLoading: isDeleting,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SmallButton extends StatelessWidget {
  const _SmallButton({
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
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 34,
        height: 34,
        decoration: BoxDecoration(
          color: (color ?? kTextSecondary).withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: isLoading
            ? Center(
                child: SizedBox(
                  width: 14,
                  height: 14,
                  child: CircularProgressIndicator(
                      strokeWidth: 2,
                      valueColor: AlwaysStoppedAnimation(
                          color ?? kTextSecondary)),
                ),
              )
            : Icon(icon, size: 16, color: color ?? kTextSecondary),
      ),
    );
  }
}

// ─── Main page ────────────────────────────────────────────────────────────────

class ClubRolesPage extends ConsumerStatefulWidget {
  const ClubRolesPage({super.key});

  @override
  ConsumerState<ClubRolesPage> createState() => _ClubRolesPageState();
}

class _ClubRolesPageState extends ConsumerState<ClubRolesPage> {
  String? _deletingId;

  @override
  Widget build(BuildContext context) {
    final rolesAsync = ref.watch(_rolesProvider);

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Roles'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            tooltip: 'Create role',
            onPressed: () => _showForm(context, null),
          ),
        ],
      ),
      body: rolesAsync.when(
        loading: () => const Padding(
          padding: EdgeInsets.all(16),
          child: ShimmerList(count: 5, itemHeight: 72),
        ),
        error: (e, _) => ErrorWidget2(
          message: 'Failed to load roles',
          onRetry: () => ref.invalidate(_rolesProvider),
        ),
        data: (roles) {
          if (roles.isEmpty) {
            return EmptyStateWidget(
              icon: Icons.shield_outlined,
              title: 'No roles yet',
              subtitle: 'Create roles to assign permissions to members.',
              action: ElevatedButton.icon(
                onPressed: () => _showForm(context, null),
                icon: const Icon(Icons.add, size: 18),
                label: const Text('Create Role'),
              ),
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: roles.length,
            separatorBuilder: (_, __) => const SizedBox(height: 10),
            itemBuilder: (_, i) {
              final role = roles[i];
              final id = role['id']?.toString() ?? '';
              return _RoleCard(
                role: role,
                isDeleting: _deletingId == id,
                onEdit: () => _showForm(context, role),
                onDelete: () => _confirmDelete(context, id,
                    role['name']?.toString() ?? 'this role'),
              );
            },
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showForm(context, null),
        backgroundColor: kPrimary,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text('Create Role'),
      ),
    );
  }

  Future<void> _showForm(BuildContext context, Map? role) async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _RoleFormSheet(role: role),
    );
    if (result == true) {
      ref.invalidate(_rolesProvider);
    }
  }

  void _confirmDelete(BuildContext context, String id, String name) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Delete role'),
        content: Text('Delete "$name"? This cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              _deleteRole(id);
            },
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }

  Future<void> _deleteRole(String id) async {
    setState(() => _deletingId = id);
    try {
      await apiClient.delete(Endpoints.domainRoles.delete(id));
      ref.invalidate(_rolesProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Role deleted')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to delete role')),
        );
      }
    } finally {
      if (mounted) setState(() => _deletingId = null);
    }
  }
}
