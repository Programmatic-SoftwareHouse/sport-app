import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/features/training/models/training_models.dart';
import 'package:nadina/features/training/services/training_service.dart';
import 'package:nadina/features/training/widgets/training_canvas.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

class TrainingDetailPage extends StatefulWidget {
  const TrainingDetailPage({super.key, required this.planId});
  final String planId;

  @override
  State<TrainingDetailPage> createState() => _TrainingDetailPageState();
}

class _TrainingDetailPageState extends State<TrainingDetailPage>
    with SingleTickerProviderStateMixin {
  TrainingPlan? _plan;
  bool _loading = true;
  String? _error;
  int _stepIndex = 0;
  bool _isPlaying = false;
  late final AnimationController _anim;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..addStatusListener(_onAnimStatus);
    _load();
  }

  void _onAnimStatus(AnimationStatus status) {
    if (status == AnimationStatus.completed &&
        _isPlaying &&
        _plan != null &&
        _plan!.steps.length > 1) {
      setState(() => _stepIndex = (_stepIndex + 1) % _plan!.steps.length);
      _anim.forward(from: 0);
    }
  }

  void _togglePlay() {
    final plan = _plan;
    if (plan == null || plan.steps.length <= 1) return;
    setState(() => _isPlaying = !_isPlaying);
    if (_isPlaying) {
      _anim.forward(from: 0);
    } else {
      _anim.stop();
    }
  }

  void _goToStep(int index) {
    setState(() {
      _isPlaying = false;
      _anim.stop();
      _stepIndex = index;
    });
  }

  /// Eased interpolation of object positions between two steps, matching the
  /// web preview's easeInOutQuad transition.
  List<DrawingObject> _interpolate(
      TrainingStep from, TrainingStep to, double t) {
    final eased =
        t < 0.5 ? 2 * t * t : 1 - math.pow(-2 * t + 2, 2) / 2;
    final fromMap = {for (final o in from.objects) o.id: o};
    final toMap = {for (final o in to.objects) o.id: o};
    final ids = <String>{...fromMap.keys, ...toMap.keys};
    final result = <DrawingObject>[];
    for (final id in ids) {
      final f = fromMap[id];
      final tObj = toMap[id];
      if (f != null && tObj != null) {
        result.add(tObj.copyWith(
          x: f.x + (tObj.x - f.x) * eased,
          y: f.y + (tObj.y - f.y) * eased,
        ));
      } else if (tObj != null) {
        result.add(tObj);
      } else if (f != null && t < 1) {
        result.add(f);
      }
    }
    return result;
  }

  /// Builds the step to render: while playing it interpolates between the
  /// current step and the next; otherwise it shows the current step as-is.
  TrainingStep _buildRenderStep(TrainingPlan plan, TrainingStep current) {
    if (!_isPlaying || plan.steps.length <= 1) return current;
    final next = plan.steps[(_stepIndex + 1) % plan.steps.length];
    return TrainingStep(
      id: 'preview',
      name: current.name,
      objects: _interpolate(current, next, _anim.value),
    );
  }

  @override
  void dispose() {
    _anim.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final plan = await TrainingService.instance.getPlan(widget.planId);
      if (mounted) setState(() { _plan = plan; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: LoadingWidget(message: 'Loading plan...'));
    if (_error != null || _plan == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Plan')),
        body: ErrorWidget2(message: _error ?? 'Plan not found'),
      );
    }

    final plan = _plan!;
    final step = plan.steps.isNotEmpty ? plan.steps[_stepIndex] : null;

    return Scaffold(
      backgroundColor: kBackground,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 60,
            pinned: true,
            backgroundColor: kNavyDark,
            iconTheme: const IconThemeData(color: Colors.white),
            title: Text(plan.title,
                style: const TextStyle(color: Colors.white)),
            actions: [
              IconButton(
                icon: const Icon(Icons.edit_outlined, color: Colors.white),
                onPressed: () =>
                    context.go('/training/${plan.id}/edit'),
              ),
            ],
          ),

          SliverPadding(
            padding: const EdgeInsets.all(16),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // Meta info
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: kCard,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: kBorder),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (plan.tags.isNotEmpty)
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          children: plan.tags
                              .map((t) => _Tag(label: t))
                              .toList(),
                        ),
                      if (plan.tags.isNotEmpty)
                        const SizedBox(height: 12),
                      Row(children: [
                        if (plan.duration != null)
                          _InfoChip(
                            icon: Icons.timer_outlined,
                            label: '${plan.duration} min',
                          ),
                        if (plan.minPlayers != null) ...[
                          const SizedBox(width: 12),
                          _InfoChip(
                            icon: Icons.people_outline,
                            label: '${plan.minPlayers}+ players',
                          ),
                        ],
                        if (plan.ageSpanMin != null) ...[
                          const SizedBox(width: 12),
                          _InfoChip(
                            icon: Icons.cake_outlined,
                            label:
                                'U${plan.ageSpanMin}–U${plan.ageSpanMax ?? '?'}',
                          ),
                        ],
                      ]),
                      if (plan.introduction != null &&
                          plan.introduction!.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        const Text('Introduction',
                            style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: kTextSecondary)),
                        const SizedBox(height: 4),
                        Text(plan.introduction!,
                            style: const TextStyle(
                                fontSize: 14, color: kTextPrimary)),
                      ],
                      if (plan.description != null &&
                          plan.description!.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        const Text('Description',
                            style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: kTextSecondary)),
                        const SizedBox(height: 4),
                        Text(plan.description!,
                            style: const TextStyle(
                                fontSize: 14, color: kTextPrimary)),
                      ],
                      if (plan.keyCoachingPoints != null &&
                          plan.keyCoachingPoints!.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        const Text('Key Coaching Points',
                            style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: kTextSecondary)),
                        const SizedBox(height: 4),
                        Text(plan.keyCoachingPoints!,
                            style: const TextStyle(
                                fontSize: 14, color: kTextPrimary)),
                      ],
                      if (plan.materials != null &&
                          plan.materials!.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        const Text('Materials',
                            style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: kTextSecondary)),
                        const SizedBox(height: 4),
                        Text(plan.materials!,
                            style: const TextStyle(
                                fontSize: 14, color: kTextPrimary)),
                      ],
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // Canvas preview
                if (plan.steps.isNotEmpty) ...[
                  _SectionLabel(
                    title: 'Steps (${plan.steps.length})',
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.arrow_back_ios, size: 18),
                          onPressed: _stepIndex > 0
                              ? () => _goToStep(_stepIndex - 1)
                              : null,
                          color: _stepIndex > 0
                              ? kPrimary
                              : kTextSecondary,
                        ),
                        Text(
                            '${_stepIndex + 1} / ${plan.steps.length}',
                            style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w600)),
                        IconButton(
                          icon: const Icon(
                              Icons.arrow_forward_ios,
                              size: 18),
                          onPressed:
                              _stepIndex < plan.steps.length - 1
                                  ? () => _goToStep(_stepIndex + 1)
                                  : null,
                          color: _stepIndex <
                                  plan.steps.length - 1
                              ? kPrimary
                              : kTextSecondary,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),

                  // Canvas viewer (animated playback)
                  Container(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: kBorder),
                    ),
                    clipBehavior: Clip.hardEdge,
                    child: AspectRatio(
                      aspectRatio: 1,
                      child: Stack(
                        children: [
                          Positioned.fill(
                            child: AnimatedBuilder(
                              animation: _anim,
                              builder: (context, _) {
                                final renderStep = _buildRenderStep(plan, step!);
                                return TrainingCanvas(
                                  step: renderStep,
                                  backgroundType: plan.backgroundType,
                                  readOnly: true,
                                );
                              },
                            ),
                          ),
                          // Play / pause control
                          if (plan.steps.length > 1)
                            Positioned(
                              bottom: 12,
                              left: 0,
                              right: 0,
                              child: Center(
                                child: GestureDetector(
                                  onTap: _togglePlay,
                                  child: Container(
                                    width: 52,
                                    height: 52,
                                    decoration: BoxDecoration(
                                      color: kPrimary,
                                      shape: BoxShape.circle,
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black
                                              .withValues(alpha: 0.3),
                                          blurRadius: 8,
                                          offset: const Offset(0, 2),
                                        ),
                                      ],
                                    ),
                                    child: Icon(
                                      _isPlaying
                                          ? Icons.pause
                                          : Icons.play_arrow,
                                      color: Colors.white,
                                      size: 28,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          // Step indicator overlay
                          Positioned(
                            top: 12,
                            right: 12,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.6),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                'Step ${_stepIndex + 1} / ${plan.steps.length}',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 12),

                  // Step chips
                  SizedBox(
                    height: 40,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: plan.steps.length,
                      separatorBuilder: (_, __) =>
                          const SizedBox(width: 8),
                      itemBuilder: (_, i) {
                        final isActive = i == _stepIndex;
                        return GestureDetector(
                          onTap: () => _goToStep(i),
                          child: AnimatedContainer(
                            duration:
                                const Duration(milliseconds: 200),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 14, vertical: 8),
                            decoration: BoxDecoration(
                              color: isActive ? kPrimary : kCard,
                              borderRadius:
                                  BorderRadius.circular(20),
                              border: Border.all(
                                color: isActive
                                    ? kPrimary
                                    : kBorder,
                              ),
                            ),
                            child: Text(
                              plan.steps[i].name.isNotEmpty
                                  ? plan.steps[i].name
                                  : 'Step ${i + 1}',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: isActive
                                    ? Colors.white
                                    : kTextPrimary,
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel({required this.title, this.trailing});
  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Text(title,
            style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: kTextPrimary)),
        const Spacer(),
        if (trailing != null) trailing!,
      ],
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: kPrimary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(label,
          style: const TextStyle(
              fontSize: 11,
              color: kPrimary,
              fontWeight: FontWeight.w500)),
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: kTextSecondary),
        const SizedBox(width: 4),
        Text(label,
            style: const TextStyle(
                fontSize: 13, color: kTextSecondary)),
      ],
    );
  }
}
