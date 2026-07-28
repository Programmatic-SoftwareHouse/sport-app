import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/features/training/models/training_models.dart';
import 'package:nadina/features/training/services/training_service.dart';
import 'package:nadina/features/training/widgets/training_canvas.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

// ─────────────────────────────────────────────────────────────────────────────
//  Training Editor – create / edit a training plan
// ─────────────────────────────────────────────────────────────────────────────

class TrainingEditorPage extends ConsumerStatefulWidget {
  const TrainingEditorPage({super.key, this.planId});
  final String? planId;

  @override
  ConsumerState<TrainingEditorPage> createState() =>
      _TrainingEditorPageState();
}

class _TrainingEditorPageState
    extends ConsumerState<TrainingEditorPage> {
  // Form
  final _titleCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _introCtrl = TextEditingController();
  final _coachingPtsCtrl = TextEditingController();
  final _materialsCtrl = TextEditingController();
  final _tagCtrl = TextEditingController();
  int _duration = 15;
  int _minPlayers = 8;
  List<String> _tags = [];
  String _backgroundType = 'tall_full';
  String _backgroundCategory = 'football';

  // Steps
  List<TrainingStep> _steps = [];
  int _currentStepIdx = 0;

  // Editor
  DrawingObjectType _activeTool = DrawingObjectType.player;
  PlayerColor _activeColor = PlayerColor.orange;
  String? _selectedObjId;

  bool _isSaving = false;
  bool _initializing = true;

  bool get _isEditing => widget.planId != null;

  @override
  void initState() {
    super.initState();
    _initEditor();
  }

  Future<void> _initEditor() async {
    if (_isEditing) {
      try {
        final plan = await TrainingService.instance
            .getPlan(widget.planId!);
        if (plan != null && mounted) {
          _titleCtrl.text = plan.title;
          _descCtrl.text = plan.description ?? '';
          _introCtrl.text = plan.introduction ?? '';
          _coachingPtsCtrl.text = plan.keyCoachingPoints ?? '';
          _materialsCtrl.text = plan.materials ?? '';
          _duration = plan.duration ?? 15;
          _minPlayers = plan.minPlayers ?? 8;
          _tags = List.from(plan.tags);
          _backgroundType = plan.backgroundType;
          _backgroundCategory = plan.backgroundCategory;
          _steps = plan.steps
              .map((s) => TrainingStep(
                    id: s.id,
                    name: s.name,
                    duration: s.duration,
                    objects: List.from(s.objects),
                  ))
              .toList();
        }
      } catch (_) {}
    }

    if (_steps.isEmpty) {
      _steps = [
        TrainingStep(id: _newId(), name: 'Step 1'),
      ];
    }

    if (mounted) setState(() => _initializing = false);
  }

  String _newId() =>
      'step_${DateTime.now().millisecondsSinceEpoch}_${math.Random().nextInt(9999)}';

  TrainingStep get _currentStep => _steps[_currentStepIdx];

  void _updateCurrentObjects(List<DrawingObject> objs) {
    setState(() {
      _steps[_currentStepIdx] = _currentStep.copyWith(objects: objs);
    });
  }

  void _addStep() {
    final newStep = TrainingStep(
      id: _newId(),
      name: 'Step ${_steps.length + 1}',
    );
    setState(() {
      _steps.add(newStep);
      _currentStepIdx = _steps.length - 1;
    });
  }

  void _deleteStep(int index) {
    if (_steps.length <= 1) return;
    setState(() {
      _steps.removeAt(index);
      if (_currentStepIdx >= _steps.length) {
        _currentStepIdx = _steps.length - 1;
      }
    });
  }

  void _deleteSelectedObj() {
    if (_selectedObjId == null) return;
    final updated = _currentStep.objects
        .where((o) => o.id != _selectedObjId)
        .toList();
    _updateCurrentObjects(updated);
    setState(() => _selectedObjId = null);
  }

  Future<void> _save() async {
    if (_titleCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a title')),
      );
      return;
    }
    setState(() => _isSaving = true);

    final session = ref.read(sessionProvider);
    final clubId = session.selectedClubId ?? '';

    // Decode userId from JWT
    String userId = 'unknown';
    final token = session.token;
    if (token != null) {
      try {
        final parts = token.split('.');
        if (parts.length >= 2) {
          final payload = String.fromCharCodes(
            _base64Decode(parts[1]),
          );
          final decoded = _simpleJsonDecode(payload);
          userId = decoded['sub']?.toString() ??
              decoded['userId']?.toString() ??
              decoded['id']?.toString() ??
              'unknown';
        }
      } catch (_) {}
    }

    final plan = TrainingPlan(
      id: widget.planId,
      clubId: clubId,
      title: _titleCtrl.text.trim(),
      description:
          _descCtrl.text.trim().isNotEmpty ? _descCtrl.text.trim() : null,
      introduction:
          _introCtrl.text.trim().isNotEmpty ? _introCtrl.text.trim() : null,
      keyCoachingPoints: _coachingPtsCtrl.text.trim().isNotEmpty
          ? _coachingPtsCtrl.text.trim()
          : null,
      materials:
          _materialsCtrl.text.trim().isNotEmpty ? _materialsCtrl.text.trim() : null,
      tags: _tags,
      duration: _duration,
      minPlayers: _minPlayers,
      backgroundType: _backgroundType,
      backgroundCategory: _backgroundCategory,
      steps: _steps,
      createdBy: userId,
    );

    try {
      if (_isEditing) {
        await TrainingService.instance.updatePlan(widget.planId!, plan);
      } else {
        await TrainingService.instance.createPlan(plan);
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_isEditing
                ? 'Plan updated!'
                : 'Plan created!'),
            backgroundColor: const Color(0xFF10B981),
          ),
        );
        context.go('/training');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Save failed: $e'),
            backgroundColor: kSecondary,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  List<int> _base64Decode(String s) {
    String padded = s;
    while (padded.length % 4 != 0) {
      padded += '=';
    }
    padded = padded.replaceAll('-', '+').replaceAll('_', '/');
    // Simple base64 decode
    const chars =
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    final bytes = <int>[];
    int buf = 0, bits = 0;
    for (final c in padded.runes) {
      final ch = String.fromCharCode(c);
      if (ch == '=') break;
      final idx = chars.indexOf(ch);
      if (idx == -1) continue;
      buf = (buf << 6) | idx;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        bytes.add((buf >> bits) & 0xFF);
      }
    }
    return bytes;
  }

  Map<String, dynamic> _simpleJsonDecode(String json) {
    final result = <String, dynamic>{};
    final pattern = RegExp(r'"(\w+)"\s*:\s*"?([^",}]+)"?');
    for (final m in pattern.allMatches(json)) {
      result[m.group(1)!] = m.group(2)?.trim();
    }
    return result;
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _descCtrl.dispose();
    _introCtrl.dispose();
    _coachingPtsCtrl.dispose();
    _materialsCtrl.dispose();
    _tagCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_initializing) {
      return const Scaffold(
          body: LoadingWidget(message: 'Loading editor...'));
    }

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        backgroundColor: kNavyDark,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          _isEditing ? 'Edit Plan' : 'New Plan',
          style: const TextStyle(color: Colors.white),
        ),
        actions: [
          TextButton(
            onPressed: _isSaving ? null : _save,
            child: _isSaving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                        color: Colors.white, strokeWidth: 2),
                  )
                : const Text('Save',
                    style: TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w700)),
          ),
        ],
      ),
      body: Column(
        children: [
          // Canvas area
          _CanvasSection(
            step: _currentStep,
            backgroundType: _backgroundType,
            activeTool: _activeTool,
            activeColor: _activeColor,
            selectedObjId: _selectedObjId,
            onObjectsChanged: _updateCurrentObjects,
            onObjectSelected: (id) =>
                setState(() => _selectedObjId = id),
            onDeleteSelected: _deleteSelectedObj,
          ),

          // Toolbar
          _Toolbar(
            activeTool: _activeTool,
            activeColor: _activeColor,
            hasSelection: _selectedObjId != null,
            onToolChanged: (t) =>
                setState(() => _activeTool = t),
            onColorChanged: (c) =>
                setState(() => _activeColor = c),
            onClear: () =>
                _updateCurrentObjects([]),
            onDeleteSelected: _deleteSelectedObj,
          ),

          // Steps row
          _StepsBar(
            steps: _steps,
            currentIdx: _currentStepIdx,
            onSelect: (i) =>
                setState(() => _currentStepIdx = i),
            onAdd: _addStep,
            onDelete: _deleteStep,
          ),

          // Details form
          Expanded(
            child: SingleChildScrollView(
              padding:
                  const EdgeInsets.fromLTRB(16, 8, 16, 80),
              child: _DetailsForm(
                titleCtrl: _titleCtrl,
                descCtrl: _descCtrl,
                introCtrl: _introCtrl,
                coachingPtsCtrl: _coachingPtsCtrl,
                materialsCtrl: _materialsCtrl,
                tagCtrl: _tagCtrl,
                tags: _tags,
                duration: _duration,
                minPlayers: _minPlayers,
                backgroundType: _backgroundType,
                onDurationChanged: (v) =>
                    setState(() => _duration = v),
                onMinPlayersChanged: (v) =>
                    setState(() => _minPlayers = v),
                onBackgroundChanged: (v) =>
                    setState(() => _backgroundType = v),
                onAddTag: (t) {
                  if (t.isNotEmpty && !_tags.contains(t)) {
                    setState(() => _tags.add(t));
                  }
                  _tagCtrl.clear();
                },
                onRemoveTag: (t) =>
                    setState(() => _tags.remove(t)),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Canvas section
// ─────────────────────────────────────────────────────────────────────────────

class _CanvasSection extends StatelessWidget {
  const _CanvasSection({
    required this.step,
    required this.backgroundType,
    required this.activeTool,
    required this.activeColor,
    required this.selectedObjId,
    required this.onObjectsChanged,
    required this.onObjectSelected,
    required this.onDeleteSelected,
  });
  final TrainingStep step;
  final String backgroundType;
  final DrawingObjectType activeTool;
  final PlayerColor activeColor;
  final String? selectedObjId;
  final void Function(List<DrawingObject>) onObjectsChanged;
  final void Function(String?) onObjectSelected;
  final VoidCallback onDeleteSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: kNavyDark,
      child: AspectRatio(
        aspectRatio: 1,
        child: TrainingCanvas(
          step: step,
          backgroundType: backgroundType,
          readOnly: false,
          activeTool: activeTool,
          activePlayerColor: activeColor,
          selectedObjectId: selectedObjId,
          onObjectsChanged: onObjectsChanged,
          onObjectSelected: onObjectSelected,
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Toolbar
// ─────────────────────────────────────────────────────────────────────────────

class _Toolbar extends StatelessWidget {
  const _Toolbar({
    required this.activeTool,
    required this.activeColor,
    required this.hasSelection,
    required this.onToolChanged,
    required this.onColorChanged,
    required this.onClear,
    required this.onDeleteSelected,
  });
  final DrawingObjectType activeTool;
  final PlayerColor activeColor;
  final bool hasSelection;
  final ValueChanged<DrawingObjectType> onToolChanged;
  final ValueChanged<PlayerColor> onColorChanged;
  final VoidCallback onClear;
  final VoidCallback onDeleteSelected;

  static const _tools = [
    (DrawingObjectType.player, Icons.person, 'Player'),
    (DrawingObjectType.ball, Icons.sports_soccer, 'Ball'),
    (DrawingObjectType.cone, Icons.change_history, 'Cone'),
    (DrawingObjectType.goal, Icons.table_rows, 'Goal'),
    (DrawingObjectType.arrow, Icons.arrow_forward, 'Arrow'),
    (DrawingObjectType.circle, Icons.circle_outlined, 'Zone'),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      color: kNavyMid,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      child: Row(
        children: [
          // Tool buttons
          ..._tools.map((t) {
            final isActive = activeTool == t.$1;
            return Padding(
              padding: const EdgeInsets.only(right: 4),
              child: GestureDetector(
                onTap: () => onToolChanged(t.$1),
                child: Container(
                  padding: const EdgeInsets.all(7),
                  decoration: BoxDecoration(
                    color: isActive
                        ? Colors.white.withValues(alpha: 0.2)
                        : Colors.transparent,
                    borderRadius: BorderRadius.circular(8),
                    border: isActive
                        ? Border.all(
                            color: Colors.white.withValues(alpha: 0.5))
                        : null,
                  ),
                  child: Icon(t.$2,
                      size: 18,
                      color: isActive
                          ? Colors.white
                          : Colors.white.withValues(alpha: 0.5)),
                ),
              ),
            );
          }),

          const Spacer(),

          // Player color picker (only visible for player tool)
          if (activeTool == DrawingObjectType.player) ...[
            ...PlayerColor.values.take(5).map((c) {
              final isActive = activeColor == c;
              return GestureDetector(
                onTap: () => onColorChanged(c),
                child: Container(
                  width: 22,
                  height: 22,
                  margin: const EdgeInsets.only(right: 4),
                  decoration: BoxDecoration(
                    color: Color(kPlayerColors[c] ?? 0xFFF97316),
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: isActive
                          ? Colors.white
                          : Colors.transparent,
                      width: 2,
                    ),
                  ),
                ),
              );
            }),
          ],

          const SizedBox(width: 8),

          // Delete selected
          if (hasSelection)
            GestureDetector(
              onTap: onDeleteSelected,
              child: Container(
                padding: const EdgeInsets.all(7),
                decoration: BoxDecoration(
                  color: kSecondary.withValues(alpha: 0.3),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(Icons.delete_outline,
                    size: 16, color: Colors.white),
              ),
            ),

          const SizedBox(width: 4),

          // Clear all
          GestureDetector(
            onTap: onClear,
            child: Container(
              padding: const EdgeInsets.all(7),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.delete_sweep_outlined,
                  size: 16, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Steps bar
// ─────────────────────────────────────────────────────────────────────────────

class _StepsBar extends StatelessWidget {
  const _StepsBar({
    required this.steps,
    required this.currentIdx,
    required this.onSelect,
    required this.onAdd,
    required this.onDelete,
  });
  final List<TrainingStep> steps;
  final int currentIdx;
  final ValueChanged<int> onSelect;
  final VoidCallback onAdd;
  final ValueChanged<int> onDelete;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 44,
      color: kNavyDark,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Row(
        children: [
          Expanded(
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: steps.length,
              separatorBuilder: (_, __) =>
                  const SizedBox(width: 6),
              itemBuilder: (_, i) {
                final isActive = i == currentIdx;
                return GestureDetector(
                  onTap: () => onSelect(i),
                  onLongPress: steps.length > 1
                      ? () => onDelete(i)
                      : null,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: isActive
                          ? Colors.white.withValues(alpha: 0.2)
                          : Colors.white.withValues(alpha: 0.06),
                      borderRadius: BorderRadius.circular(8),
                      border: isActive
                          ? Border.all(
                              color: Colors.white.withValues(alpha: 0.5))
                          : null,
                    ),
                    child: Text(
                      steps[i].name.isNotEmpty
                          ? steps[i].name
                          : 'S${i + 1}',
                      style: TextStyle(
                        fontSize: 12,
                        color: isActive
                            ? Colors.white
                            : Colors.white.withValues(alpha: 0.5),
                        fontWeight: isActive
                            ? FontWeight.w600
                            : FontWeight.w400,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: onAdd,
            child: Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.add,
                  size: 16, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Details form
// ─────────────────────────────────────────────────────────────────────────────

class _DetailsForm extends StatelessWidget {
  const _DetailsForm({
    required this.titleCtrl,
    required this.descCtrl,
    required this.introCtrl,
    required this.coachingPtsCtrl,
    required this.materialsCtrl,
    required this.tagCtrl,
    required this.tags,
    required this.duration,
    required this.minPlayers,
    required this.backgroundType,
    required this.onDurationChanged,
    required this.onMinPlayersChanged,
    required this.onBackgroundChanged,
    required this.onAddTag,
    required this.onRemoveTag,
  });

  final TextEditingController titleCtrl;
  final TextEditingController descCtrl;
  final TextEditingController introCtrl;
  final TextEditingController coachingPtsCtrl;
  final TextEditingController materialsCtrl;
  final TextEditingController tagCtrl;
  final List<String> tags;
  final int duration;
  final int minPlayers;
  final String backgroundType;
  final ValueChanged<int> onDurationChanged;
  final ValueChanged<int> onMinPlayersChanged;
  final ValueChanged<String> onBackgroundChanged;
  final ValueChanged<String> onAddTag;
  final ValueChanged<String> onRemoveTag;

  static const _backgrounds = [
    ('tall_full', 'Full Field'),
    ('half_north', 'Half North'),
    ('half_south', 'Half South'),
    ('wide_full', 'Wide Field'),
    ('square_plain', 'Box'),
  ];

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 8),
        _field('Title *', titleCtrl, hint: 'e.g. Pressing drill'),
        const SizedBox(height: 12),
        _field('Description', descCtrl, hint: 'Describe the exercise...', maxLines: 2),
        const SizedBox(height: 12),
        _field('Introduction', introCtrl, hint: 'How to introduce it...', maxLines: 2),
        const SizedBox(height: 12),
        _field('Key Coaching Points', coachingPtsCtrl, hint: 'Focus points...', maxLines: 2),
        const SizedBox(height: 12),
        _field('Materials', materialsCtrl, hint: 'e.g. cones, balls...'),

        const SizedBox(height: 12),

        // Numbers row
        Row(children: [
          Expanded(
            child: _NumberField(
              label: 'Duration (min)',
              value: duration,
              min: 1,
              max: 120,
              onChanged: onDurationChanged,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: _NumberField(
              label: 'Min Players',
              value: minPlayers,
              min: 1,
              max: 50,
              onChanged: onMinPlayersChanged,
            ),
          ),
        ]),

        const SizedBox(height: 12),

        // Background picker
        const Text('Field Background',
            style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: kTextSecondary)),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: _backgrounds.map((b) {
            final isActive = backgroundType == b.$1;
            return GestureDetector(
              onTap: () => onBackgroundChanged(b.$1),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color:
                      isActive ? kPrimary : kCard,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: isActive ? kPrimary : kBorder,
                  ),
                ),
                child: Text(
                  b.$2,
                  style: TextStyle(
                    fontSize: 12,
                    color: isActive ? Colors.white : kTextPrimary,
                    fontWeight: isActive
                        ? FontWeight.w600
                        : FontWeight.w400,
                  ),
                ),
              ),
            );
          }).toList(),
        ),

        const SizedBox(height: 12),

        // Tags
        const Text('Tags',
            style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: kTextSecondary)),
        const SizedBox(height: 6),
        Row(children: [
          Expanded(
            child: TextField(
              controller: tagCtrl,
              decoration: InputDecoration(
                hintText: 'Add tag...',
                contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12, vertical: 10),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: const BorderSide(color: kBorder),
                ),
              ),
              onSubmitted: onAddTag,
            ),
          ),
          const SizedBox(width: 8),
          ElevatedButton(
            onPressed: () => onAddTag(tagCtrl.text.trim()),
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.symmetric(
                  horizontal: 16, vertical: 12),
              minimumSize: Size.zero,
            ),
            child: const Text('Add'),
          ),
        ]),
        if (tags.isNotEmpty) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 4,
            children: tags
                .map((t) => Chip(
                      label: Text(t,
                          style: const TextStyle(fontSize: 12)),
                      deleteIcon: const Icon(Icons.close, size: 14),
                      onDeleted: () => onRemoveTag(t),
                      backgroundColor: kPrimary.withValues(alpha: 0.08),
                      side: const BorderSide(
                          color: kPrimary, width: 0.5),
                    ))
                .toList(),
          ),
        ],
      ],
    );
  }

  Widget _field(String label, TextEditingController ctrl,
      {String? hint, int maxLines = 1}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label,
            style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: kTextSecondary)),
        const SizedBox(height: 6),
        TextField(
          controller: ctrl,
          maxLines: maxLines,
          decoration: InputDecoration(
            hintText: hint,
            contentPadding: const EdgeInsets.symmetric(
                horizontal: 12, vertical: 10),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(color: kBorder),
            ),
          ),
        ),
      ],
    );
  }
}

class _NumberField extends StatelessWidget {
  const _NumberField({
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
  });
  final String label;
  final int value;
  final int min;
  final int max;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label,
            style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: kTextSecondary)),
        const SizedBox(height: 6),
        Container(
          decoration: BoxDecoration(
            color: kCard,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: kBorder),
          ),
          child: Row(
            children: [
              IconButton(
                icon: const Icon(Icons.remove, size: 18),
                onPressed: value > min
                    ? () => onChanged(value - 1)
                    : null,
              ),
              Expanded(
                child: Text(
                  '$value',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 15),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.add, size: 18),
                onPressed: value < max
                    ? () => onChanged(value + 1)
                    : null,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
