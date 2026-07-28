import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

// ─── Data model ───────────────────────────────────────────────────────────────

class _GroupNode {
  final String id;
  final String name;
  final String description;
  final String? parentGroupId;
  final String? sportId;
  final bool isActive;
  final List<_GroupNode> subGroups;

  const _GroupNode({
    required this.id,
    required this.name,
    required this.description,
    this.parentGroupId,
    this.sportId,
    required this.isActive,
    required this.subGroups,
  });

  static _GroupNode fromMap(Map m) {
    final rawSubs = m['subGroups'] ?? m['children'] ?? m['subgroups'] ?? [];
    final subs = rawSubs is List
        ? rawSubs.map((e) => _GroupNode.fromMap(e as Map)).toList()
        : <_GroupNode>[];
    return _GroupNode(
      id: m['id']?.toString() ?? '',
      name: m['name']?.toString() ?? '',
      description: m['description']?.toString() ?? '',
      parentGroupId: m['parentGroupId']?.toString(),
      sportId: m['sportId']?.toString(),
      isActive: m['isActive'] as bool? ?? true,
      subGroups: subs,
    );
  }

  int get descendantCount =>
      subGroups.fold(0, (s, c) => s + 1 + c.descendantCount);
}

// ─── Provider ─────────────────────────────────────────────────────────────────

final _groupsProvider =
    FutureProvider.autoDispose.family<List<_GroupNode>, String?>(
        (ref, sportId) async {
  final params = sportId != null ? {'sportId': sportId} : null;
  final res = await apiClient.get(Endpoints.groups.list,
      queryParameters: params);
  final data = res.data;
  List raw = [];
  if (data is Map) {
    final d = data['data'];
    if (d is List) raw = d;
    if (d is Map) raw = (d['items'] as List? ?? []);
  } else if (data is List) {
    raw = data;
  }
  return raw.map((e) => _GroupNode.fromMap(e as Map)).toList();
});

// ─── Flatten helpers ──────────────────────────────────────────────────────────

List<({_GroupNode group, int depth})> _flattenTree(
    List<_GroupNode> nodes, int depth) {
  final result = <({_GroupNode group, int depth})>[];
  for (final n in nodes) {
    result.add((group: n, depth: depth));
    result.addAll(_flattenTree(n.subGroups, depth + 1));
  }
  return result;
}

bool _matchesQuery(_GroupNode g, String q) {
  if (g.name.toLowerCase().contains(q)) return true;
  if (g.description.toLowerCase().contains(q)) return true;
  return g.subGroups.any((c) => _matchesQuery(c, q));
}

// ─── Group form sheet ─────────────────────────────────────────────────────────

class _GroupFormSheet extends ConsumerStatefulWidget {
  const _GroupFormSheet({
    required this.sportId,
    required this.allGroups,
    this.group,
    this.initialParentId,
  });
  final String sportId;
  final List<({_GroupNode group, int depth})> allGroups;
  final _GroupNode? group;
  final String? initialParentId;

  @override
  ConsumerState<_GroupFormSheet> createState() => _GroupFormSheetState();
}

class _GroupFormSheetState extends ConsumerState<_GroupFormSheet> {
  late final TextEditingController _nameController;
  late final TextEditingController _descController;
  late String _parentGroupId;
  late bool _isActive;
  bool _isSaving = false;
  bool _showParentPicker = false;

  bool get _isEdit => widget.group != null;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(
        text: widget.group?.name ?? '');
    _descController = TextEditingController(
        text: widget.group?.description ?? '');
    _parentGroupId =
        widget.initialParentId ?? widget.group?.parentGroupId ?? '';
    _isActive = widget.group?.isActive ?? true;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _descController.dispose();
    super.dispose();
  }

  String _parentLabel() {
    if (_parentGroupId.isEmpty) return 'None (top-level)';
    try {
      return widget.allGroups
          .firstWhere((e) => e.group.id == _parentGroupId)
          .group
          .name;
    } catch (_) {
      return 'None (top-level)';
    }
  }

  Future<void> _save() async {
    final name = _nameController.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Group name is required')),
      );
      return;
    }
    setState(() => _isSaving = true);
    try {
      if (_isEdit) {
        await apiClient.put(
          Endpoints.groups.byId(widget.group!.id),
          data: {
            'name': name,
            'description': _descController.text.trim().isEmpty
                ? null
                : _descController.text.trim(),
            'parentGroupId':
                _parentGroupId.isEmpty ? null : _parentGroupId,
            'isActive': _isActive,
          },
        );
      } else {
        await apiClient.post(
          Endpoints.groups.list,
          data: {
            'name': name,
            'description': _descController.text.trim().isEmpty
                ? null
                : _descController.text.trim(),
            'sportId': widget.sportId,
            'parentGroupId':
                _parentGroupId.isEmpty ? null : _parentGroupId,
          },
        );
      }
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_isEdit
                ? 'Failed to update group'
                : 'Failed to create group'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    // Filter out the group itself (can't be its own parent)
    final parentOptions = widget.allGroups
        .where((e) => e.group.id != widget.group?.id)
        .toList();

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
                    _isEdit ? 'Edit Group' : 'New Group',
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
              if (!_isEdit)
                const Text(
                  'Add a group to this sport\'s hierarchy.',
                  style: TextStyle(fontSize: 13, color: kTextSecondary),
                ),
              const SizedBox(height: 16),

              _label('Name'),
              const SizedBox(height: 6),
              TextField(
                controller: _nameController,
                autofocus: true,
                decoration:
                    _inputDecoration('e.g. Under-17 Squad'),
              ),
              const SizedBox(height: 12),

              _label('Description (optional)'),
              const SizedBox(height: 6),
              TextField(
                controller: _descController,
                decoration: _inputDecoration('Short description…'),
                maxLines: 2,
              ),
              const SizedBox(height: 12),

              // Parent group picker
              _label('Parent group (optional)'),
              const SizedBox(height: 6),
              GestureDetector(
                onTap: () =>
                    setState(() => _showParentPicker = !_showParentPicker),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 14, vertical: 13),
                  decoration: BoxDecoration(
                    border: Border.all(
                        color: _showParentPicker ? kPrimary : kBorder),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          _parentLabel(),
                          style: TextStyle(
                            fontSize: 14,
                            color: _parentGroupId.isEmpty
                                ? kTextSecondary
                                : kTextPrimary,
                          ),
                        ),
                      ),
                      Icon(
                        _showParentPicker
                            ? Icons.keyboard_arrow_up
                            : Icons.keyboard_arrow_down,
                        size: 18,
                        color: kTextSecondary,
                      ),
                    ],
                  ),
                ),
              ),
              if (_showParentPicker) ...[
                const SizedBox(height: 4),
                Container(
                  constraints: const BoxConstraints(maxHeight: 200),
                  decoration: BoxDecoration(
                    border: Border.all(color: kBorder),
                    borderRadius: BorderRadius.circular(10),
                    color: kCard,
                  ),
                  child: ListView(
                    shrinkWrap: true,
                    children: [
                      // None option
                      _ParentOption(
                        label: 'None (top-level)',
                        indent: 0,
                        isSelected: _parentGroupId.isEmpty,
                        onTap: () => setState(() {
                          _parentGroupId = '';
                          _showParentPicker = false;
                        }),
                      ),
                      ...parentOptions.map((e) => _ParentOption(
                            label: e.group.name,
                            indent: e.depth,
                            isSelected: _parentGroupId == e.group.id,
                            onTap: () => setState(() {
                              _parentGroupId = e.group.id;
                              _showParentPicker = false;
                            }),
                          )),
                    ],
                  ),
                ),
              ],

              if (_isEdit) ...[
                const SizedBox(height: 12),
                GestureDetector(
                  onTap: () =>
                      setState(() => _isActive = !_isActive),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      border: Border.all(color: kBorder),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Group is active',
                                style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w500),
                              ),
                              Text(
                                _isActive
                                    ? 'Members can join this group'
                                    : 'Group is currently inactive',
                                style: const TextStyle(
                                    fontSize: 12, color: kTextSecondary),
                              ),
                            ],
                          ),
                        ),
                        Switch.adaptive(
                          value: _isActive,
                          onChanged: (v) => setState(() => _isActive = v),
                          activeThumbColor: kPrimary,
                          activeTrackColor: kPrimary.withValues(alpha: 0.4),
                        ),
                      ],
                    ),
                  ),
                ),
              ],

              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(context),
                      style: OutlinedButton.styleFrom(
                        padding:
                            const EdgeInsets.symmetric(vertical: 13),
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
                        padding:
                            const EdgeInsets.symmetric(vertical: 13),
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
                          : Text(_isEdit
                              ? 'Save changes'
                              : 'Create group'),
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
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: kPrimary),
        ),
      );
}

class _ParentOption extends StatelessWidget {
  const _ParentOption({
    required this.label,
    required this.indent,
    required this.isSelected,
    required this.onTap,
  });
  final String label;
  final int indent;
  final bool isSelected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        color: isSelected
            ? kPrimary.withValues(alpha: 0.07)
            : Colors.transparent,
        padding: EdgeInsets.only(
          left: 14.0 + indent * 16.0,
          right: 14,
          top: 10,
          bottom: 10,
        ),
        child: Row(
          children: [
            if (indent > 0)
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Text(
                  '↳',
                  style: TextStyle(
                      color: kTextSecondary.withValues(alpha: 0.6),
                      fontSize: 12),
                ),
              ),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 14,
                  color:
                      isSelected ? kPrimary : kTextPrimary,
                  fontWeight: isSelected
                      ? FontWeight.w600
                      : FontWeight.w400,
                ),
              ),
            ),
            if (isSelected)
              const Icon(Icons.check, size: 16, color: kPrimary),
          ],
        ),
      ),
    );
  }
}

// ─── Sub-group row (nested) ───────────────────────────────────────────────────

class _SubGroupRow extends StatefulWidget {
  const _SubGroupRow({
    required this.group,
    required this.depth,
    required this.onEdit,
    required this.onDelete,
    required this.onAddChild,
  });
  final _GroupNode group;
  final int depth;
  final ValueChanged<_GroupNode> onEdit;
  final ValueChanged<_GroupNode> onDelete;
  final ValueChanged<String> onAddChild;

  @override
  State<_SubGroupRow> createState() => _SubGroupRowState();
}

class _SubGroupRowState extends State<_SubGroupRow> {
  bool _expanded = true;

  @override
  Widget build(BuildContext context) {
    final hasChildren = widget.group.subGroups.isNotEmpty;
    final indent = (widget.depth - 1) * 20.0 + 12.0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: hasChildren
              ? () => setState(() => _expanded = !_expanded)
              : null,
          child: Padding(
            padding: EdgeInsets.only(
                left: indent, right: 12, top: 8, bottom: 8),
            child: Row(
              children: [
                // Expand toggle
                SizedBox(
                  width: 20,
                  height: 20,
                  child: hasChildren
                      ? Icon(
                          _expanded
                              ? Icons.keyboard_arrow_down
                              : Icons.keyboard_arrow_right,
                          size: 16,
                          color: kTextSecondary,
                        )
                      : null,
                ),
                const SizedBox(width: 6),
                // Accent dot
                Container(
                  width: 6,
                  height: 6,
                  decoration: BoxDecoration(
                    color: widget.depth == 1
                        ? const Color(0xFF93A8D8)
                        : const Color(0xFFBCC8E4),
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              widget.group.name.isNotEmpty
                                  ? widget.group.name
                                  : widget.group.id,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                                color: Color(0xFF2A3A5E),
                              ),
                            ),
                          ),
                          if (widget.group.description.isNotEmpty) ...[
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                widget.group.description,
                                style: const TextStyle(
                                    fontSize: 11,
                                    color: kTextSecondary),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
                // Children count badge
                if (hasChildren)
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 7, vertical: 2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF1FB),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      '${widget.group.subGroups.length}',
                      style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF5A72B0)),
                    ),
                  ),
                // Status badge
                const SizedBox(width: 6),
                _StatusPill(isActive: widget.group.isActive),
                const SizedBox(width: 6),
                // Actions
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _TinyBtn(
                      icon: Icons.add,
                      onTap: () => widget.onAddChild(widget.group.id),
                      tooltip: 'Add sub-group',
                    ),
                    _TinyBtn(
                      icon: Icons.edit_outlined,
                      onTap: () => widget.onEdit(widget.group),
                      tooltip: 'Edit',
                    ),
                    _TinyBtn(
                      icon: Icons.delete_outline,
                      onTap: () => widget.onDelete(widget.group),
                      tooltip: 'Delete',
                      color: Colors.red,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        if (hasChildren && _expanded)
          ...widget.group.subGroups.map((child) => _SubGroupRow(
                group: child,
                depth: widget.depth + 1,
                onEdit: widget.onEdit,
                onDelete: widget.onDelete,
                onAddChild: widget.onAddChild,
              )),
      ],
    );
  }
}

// ─── Root group card ──────────────────────────────────────────────────────────

class _RootGroupCard extends StatefulWidget {
  const _RootGroupCard({
    required this.group,
    required this.onEdit,
    required this.onDelete,
    required this.onAddChild,
  });
  final _GroupNode group;
  final ValueChanged<_GroupNode> onEdit;
  final ValueChanged<_GroupNode> onDelete;
  final ValueChanged<String> onAddChild;

  @override
  State<_RootGroupCard> createState() => _RootGroupCardState();
}

class _RootGroupCardState extends State<_RootGroupCard> {
  bool _expanded = true;

  @override
  Widget build(BuildContext context) {
    final hasChildren = widget.group.subGroups.isNotEmpty;
    final total = widget.group.descendantCount;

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
          // Card header
          InkWell(
            onTap: hasChildren
                ? () => setState(() => _expanded = !_expanded)
                : null,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 12, 14),
              child: Row(
                children: [
                  // Expand toggle
                  Container(
                    width: 28,
                    height: 28,
                    decoration: BoxDecoration(
                      color: hasChildren
                          ? const Color(0xFFEEF1FB)
                          : const Color(0xFFF4F6FC),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Icon(
                      _expanded && hasChildren
                          ? Icons.keyboard_arrow_down
                          : Icons.keyboard_arrow_right,
                      size: 16,
                      color: hasChildren
                          ? const Color(0xFF5A72B0)
                          : const Color(0xFFC0CBE0),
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
                                widget.group.name.isNotEmpty
                                    ? widget.group.name
                                    : widget.group.id,
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: kNavyDark,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            _StatusPill(isActive: widget.group.isActive),
                            if (total > 0) ...[
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF0F4FF),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(Icons.account_tree_outlined,
                                        size: 10,
                                        color: Color(0xFF5A72B0)),
                                    const SizedBox(width: 3),
                                    Text(
                                      '$total nested',
                                      style: const TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w600,
                                          color: Color(0xFF5A72B0)),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ],
                        ),
                        if (widget.group.description.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            widget.group.description,
                            style: const TextStyle(
                                fontSize: 12, color: kTextSecondary),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ],
                    ),
                  ),
                  // Actions
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _IconBtn(
                        icon: Icons.add,
                        onTap: () =>
                            widget.onAddChild(widget.group.id),
                        tooltip: 'Add sub-group',
                      ),
                      _IconBtn(
                        icon: Icons.edit_outlined,
                        onTap: () => widget.onEdit(widget.group),
                        tooltip: 'Edit',
                      ),
                      _IconBtn(
                        icon: Icons.delete_outline,
                        onTap: () => widget.onDelete(widget.group),
                        tooltip: 'Delete',
                        color: Colors.red,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          // Sub-groups
          if (hasChildren && _expanded) ...[
            const Divider(height: 1, color: Color(0xFFEDF1FB)),
            Container(
              color: const Color(0xFFFAFBFF),
              padding: const EdgeInsets.fromLTRB(0, 4, 12, 8),
              child: Column(
                children: widget.group.subGroups
                    .map((child) => _SubGroupRow(
                          group: child,
                          depth: 1,
                          onEdit: widget.onEdit,
                          onDelete: widget.onDelete,
                          onAddChild: widget.onAddChild,
                        ))
                    .toList(),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ─── Shared small widgets ─────────────────────────────────────────────────────

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.isActive});
  final bool isActive;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: isActive
            ? const Color(0xFFE8F5E9)
            : const Color(0xFFFFEBEE),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        isActive ? 'Active' : 'Inactive',
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w600,
          color: isActive
              ? const Color(0xFF2E7D32)
              : const Color(0xFFC62828),
        ),
      ),
    );
  }
}

class _TinyBtn extends StatelessWidget {
  const _TinyBtn({
    required this.icon,
    required this.onTap,
    required this.tooltip,
    this.color,
  });
  final IconData icon;
  final VoidCallback onTap;
  final String tooltip;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: 26,
          height: 26,
          margin: const EdgeInsets.only(left: 3),
          decoration: BoxDecoration(
            color: (color ?? kTextSecondary).withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(6),
          ),
          child: Icon(icon,
              size: 13, color: color ?? kTextSecondary),
        ),
      ),
    );
  }
}

class _IconBtn extends StatelessWidget {
  const _IconBtn({
    required this.icon,
    required this.onTap,
    required this.tooltip,
    this.color,
  });
  final IconData icon;
  final VoidCallback onTap;
  final String tooltip;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: 32,
          height: 32,
          margin: const EdgeInsets.only(left: 4),
          decoration: BoxDecoration(
            color: (color ?? const Color(0xFF5A72B0)).withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: (color ?? const Color(0xFFDDE8FF)).withValues(alpha: 0.6),
            ),
          ),
          child: Icon(icon,
              size: 15, color: color ?? const Color(0xFF5A72B0)),
        ),
      ),
    );
  }
}

// ─── Main page ────────────────────────────────────────────────────────────────

class GroupsPage extends ConsumerStatefulWidget {
  const GroupsPage({super.key});

  @override
  ConsumerState<GroupsPage> createState() => _GroupsPageState();
}

class _GroupsPageState extends ConsumerState<GroupsPage> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final sportId = session.selectedSportId;
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Groups'),
        actions: [
          if (sportId != null)
            IconButton(
              icon: const Icon(Icons.add),
              tooltip: 'New group',
              onPressed: () => _showForm(context, sportId, null, null),
            ),
        ],
      ),
      body: _buildBody(context, clubId, sportId),
    );
  }

  Widget _buildBody(BuildContext context, String? clubId, String? sportId) {
    if (clubId == null) {
      return const EmptyStateWidget(
        icon: Icons.groups_outlined,
        title: 'No club configured',
        subtitle: 'Set a CLUB_ID in the app configuration.',
      );
    }
    if (sportId == null) {
      return const EmptyStateWidget(
        icon: Icons.groups_outlined,
        title: 'No sport selected',
        subtitle:
            'Pick a sport from the sidebar to load and manage its groups.',
      );
    }

    final groupsAsync = ref.watch(_groupsProvider(sportId));

    return groupsAsync.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: ShimmerList(count: 5, itemHeight: 80),
      ),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load groups',
        onRetry: () => ref.invalidate(_groupsProvider(sportId)),
      ),
      data: (groups) {
        final allFlat = _flattenTree(groups, 0);
        final totalCount = allFlat.length;

        List<_GroupNode> filtered = groups;
        if (_search.isNotEmpty) {
          final q = _search.toLowerCase();
          filtered = groups.where((g) => _matchesQuery(g, q)).toList();
        }

        return Column(
          children: [
            // Header banner
            Container(
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [kNavyDark, kNavyMid],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Groups',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Organise members into a group hierarchy.',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.6),
                            fontSize: 12,
                          ),
                        ),
                        if (totalCount > 0) ...[
                          const SizedBox(height: 6),
                          Text(
                            '$totalCount group${totalCount != 1 ? 's' : ''}',
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.5),
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  GestureDetector(
                    onTap: () =>
                        _showForm(context, sportId, null, null),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 9),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.add,
                              size: 16, color: kNavyDark),
                          const SizedBox(width: 6),
                          Text(
                            'New group',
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

            // Search bar (only if groups exist)
            if (totalCount > 0)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                child: TextField(
                  onChanged: (v) => setState(() => _search = v),
                  decoration: InputDecoration(
                    hintText: 'Search groups…',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: _search.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close, size: 16),
                            onPressed: () =>
                                setState(() => _search = ''),
                          )
                        : null,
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

            // Content
            Expanded(
              child: groups.isEmpty
                  ? EmptyStateWidget(
                      icon: Icons.account_tree_outlined,
                      title: 'No groups yet',
                      subtitle:
                          'Create your first group to organise this sport.',
                      action: ElevatedButton.icon(
                        onPressed: () =>
                            _showForm(context, sportId, null, null),
                        icon: const Icon(Icons.add, size: 18),
                        label: const Text('Create first group'),
                      ),
                    )
                  : filtered.isEmpty
                      ? EmptyStateWidget(
                          icon: Icons.search_off,
                          title: 'No results',
                          subtitle:
                              'No groups match "$_search".',
                          action: TextButton(
                            onPressed: () =>
                                setState(() => _search = ''),
                            child: const Text('Clear search'),
                          ),
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
                          itemCount: filtered.length,
                          separatorBuilder: (_, __) =>
                              const SizedBox(height: 10),
                          itemBuilder: (_, i) => _RootGroupCard(
                            group: filtered[i],
                            onEdit: (g) => _showForm(
                                context, sportId, g, null),
                            onDelete: (g) =>
                                _confirmDelete(context, sportId, g),
                            onAddChild: (parentId) => _showForm(
                                context, sportId, null, parentId),
                          ),
                        ),
            ),
          ],
        );
      },
    );
  }

  Future<void> _showForm(
    BuildContext context,
    String sportId,
    _GroupNode? group,
    String? initialParentId,
  ) async {
    final session = ref.read(sessionProvider);
    final sportIdForFetch = session.selectedSportId;

    // Build flat list for parent picker
    final groupsAsync = ref.read(_groupsProvider(sportIdForFetch));
    final currentGroups = groupsAsync.valueOrNull ?? [];
    final allFlat = _flattenTree(currentGroups, 0);

    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _GroupFormSheet(
        sportId: sportId,
        allGroups: allFlat,
        group: group,
        initialParentId: initialParentId,
      ),
    );
    if (result == true) {
      ref.invalidate(_groupsProvider(sportId));
    }
  }

  void _confirmDelete(
      BuildContext context, String sportId, _GroupNode group) {
    final hasChildren = group.subGroups.isNotEmpty;
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Delete group'),
        content: Text(
          hasChildren
              ? 'Delete "${group.name}"? This will permanently remove the group and all ${group.descendantCount} sub-group${group.descendantCount != 1 ? 's' : ''}. This cannot be undone.'
              : 'Delete "${group.name}"? This cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              _deleteGroup(sportId, group.id);
            },
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }

  Future<void> _deleteGroup(String sportId, String groupId) async {
    try {
      await apiClient.delete(Endpoints.groups.byId(groupId));
      ref.invalidate(_groupsProvider(sportId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Group deleted')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to delete group')),
        );
      }
    }
  }
}
