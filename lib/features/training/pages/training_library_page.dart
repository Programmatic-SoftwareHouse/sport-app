import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/firebase/firebase_service.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/features/training/models/training_models.dart';
import 'package:nadina/features/training/services/training_service.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';
import 'package:nadina/shared/widgets/menu_button.dart';

// ── Riverpod stream provider ───────────────────────────────────────────────

final _trainingPlansProvider =
    StreamProvider.autoDispose.family<List<TrainingPlan>, String>(
  (ref, clubId) => TrainingService.instance.plansStream(clubId),
);

// ── Page ──────────────────────────────────────────────────────────────────

class TrainingLibraryPage extends ConsumerStatefulWidget {
  const TrainingLibraryPage({super.key});

  @override
  ConsumerState<TrainingLibraryPage> createState() =>
      _TrainingLibraryPageState();
}

class _TrainingLibraryPageState
    extends ConsumerState<TrainingLibraryPage> {
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Training Library'),
        actions: [
          if (clubId != null)
            IconButton(
              icon: const Icon(Icons.add),
              tooltip: 'New training plan',
              onPressed: () => context.go('/training/new'),
            ),
        ],
      ),
      body: !FirebaseService.isInitialized
          ? const EmptyStateWidget(
              icon: Icons.cloud_off_outlined,
              title: 'Firebase not configured',
              subtitle:
                  'Add Firebase credentials to assets/.env to use this feature.',
            )
          : clubId == null
              ? const EmptyStateWidget(
                  icon: Icons.fitness_center_outlined,
                  title: 'No club selected',
                  subtitle: 'Select a club to view training plans.',
                )
              : _TrainingBody(
                  clubId: clubId,
                  search: _search,
                  onSearchChanged: (v) =>
                      setState(() => _search = v),
                ),
      floatingActionButton: clubId != null &&
              FirebaseService.isInitialized
          ? FloatingActionButton.extended(
              onPressed: () => context.go('/training/new'),
              backgroundColor: kPrimary,
              icon: const Icon(Icons.add, color: Colors.white),
              label: const Text(
                'New Plan',
                style: TextStyle(color: Colors.white),
              ),
            )
          : null,
    );
  }
}

// ── Body ──────────────────────────────────────────────────────────────────

class _TrainingBody extends ConsumerWidget {
  const _TrainingBody({
    required this.clubId,
    required this.search,
    required this.onSearchChanged,
  });
  final String clubId;
  final String search;
  final ValueChanged<String> onSearchChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final plansAsync = ref.watch(_trainingPlansProvider(clubId));

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
          child: TextField(
            onChanged: onSearchChanged,
            decoration: InputDecoration(
              hintText: 'Search training plans...',
              prefixIcon: const Icon(Icons.search, size: 20),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: kBorder),
              ),
              contentPadding: const EdgeInsets.symmetric(
                  horizontal: 16, vertical: 12),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Expanded(
          child: plansAsync.when(
            loading: () => const Padding(
              padding: EdgeInsets.all(16),
              child: ShimmerList(count: 5, itemHeight: 110),
            ),
            error: (e, _) => ErrorWidget2(
              message:
                  'Failed to load plans: ${e.toString().split('\n').first}',
              onRetry: () =>
                  ref.invalidate(_trainingPlansProvider(clubId)),
            ),
            data: (plans) {
              final filtered = search.isEmpty
                  ? plans
                  : plans.where((p) {
                      final q = search.toLowerCase();
                      return p.title.toLowerCase().contains(q) ||
                          (p.description ?? '')
                              .toLowerCase()
                              .contains(q) ||
                          p.tags.any(
                              (t) => t.toLowerCase().contains(q));
                    }).toList();

              if (filtered.isEmpty) {
                return EmptyStateWidget(
                  icon: Icons.fitness_center_outlined,
                  title: plans.isEmpty
                      ? 'No training plans yet'
                      : 'No plans match your search',
                  subtitle: plans.isEmpty
                      ? 'Tap + to create your first training plan.'
                      : null,
                );
              }

              return ListView.separated(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
                itemCount: filtered.length,
                separatorBuilder: (_, __) =>
                    const SizedBox(height: 12),
                itemBuilder: (_, i) => _PlanCard(
                  plan: filtered[i],
                  onTap: () => context
                      .go('/training/${filtered[i].id}'),
                  onEdit: () => context
                      .go('/training/${filtered[i].id}/edit'),
                  onDelete: () =>
                      _confirmDelete(context, filtered[i]),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  void _confirmDelete(BuildContext context, TrainingPlan plan) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16)),
        title: const Text('Delete plan?'),
        content: Text(
            'Are you sure you want to delete "${plan.title}"? This cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
                backgroundColor: kSecondary),
            onPressed: () async {
              Navigator.pop(ctx);
              await TrainingService.instance
                  .deletePlan(plan.id!);
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Plan deleted'),
                    backgroundColor: kSecondary,
                  ),
                );
              }
            },
            child: const Text('Delete',
                style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}

// ── Plan card ─────────────────────────────────────────────────────────────

class _PlanCard extends StatelessWidget {
  const _PlanCard({
    required this.plan,
    required this.onTap,
    required this.onEdit,
    required this.onDelete,
  });
  final TrainingPlan plan;
  final VoidCallback onTap;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    // Prefer the animated GIF preview, then a static thumbnail (matching web).
    final previewUrl = (plan.gifUrl != null && plan.gifUrl!.isNotEmpty)
        ? plan.gifUrl
        : (plan.thumbnail != null && plan.thumbnail!.isNotEmpty)
            ? plan.thumbnail
            : null;
    final hasThumb =
        previewUrl != null && previewUrl.startsWith('http');

    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: kCard,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: kBorder),
        ),
        child: Row(
          children: [
            // Thumbnail / field preview
            ClipRRect(
              borderRadius: const BorderRadius.horizontal(
                  left: Radius.circular(15)),
              child: SizedBox(
                width: 100,
                height: 110,
                child: hasThumb
                    ? Image.network(
                        previewUrl,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) =>
                            _FieldThumb(plan: plan),
                      )
                    : _FieldThumb(plan: plan),
              ),
            ),

            // Content
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      plan.title,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: kTextPrimary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (plan.description != null &&
                        plan.description!.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        plan.description!,
                        style: const TextStyle(
                            fontSize: 12, color: kTextSecondary),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        if (plan.duration != null)
                          _MiniChip(
                            icon: Icons.timer_outlined,
                            label: '${plan.duration} min',
                          ),
                        if (plan.minPlayers != null)
                          _MiniChip(
                            icon: Icons.people_outline,
                            label: '${plan.minPlayers}+ players',
                          ),
                        _MiniChip(
                          icon: Icons.layers_outlined,
                          label:
                              '${plan.steps.length} step${plan.steps.length != 1 ? "s" : ""}',
                        ),
                        ...plan.tags.take(2).map(
                              (t) => Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: kPrimary.withValues(alpha: 0.08),
                                  borderRadius:
                                      BorderRadius.circular(5),
                                ),
                                child: Text(
                                  t,
                                  style: const TextStyle(
                                    fontSize: 10,
                                    color: kPrimary,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ),
                      ],
                    ),
                    if (plan.createdAt != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        DateFormat('MMM d, y').format(plan.createdAt!),
                        style: const TextStyle(
                            fontSize: 10, color: kTextSecondary),
                      ),
                    ],
                  ],
                ),
              ),
            ),

            // Actions
            Column(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                IconButton(
                  icon: const Icon(Icons.edit_outlined,
                      size: 18, color: kTextSecondary),
                  onPressed: onEdit,
                  tooltip: 'Edit',
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline,
                      size: 18, color: kSecondary),
                  onPressed: onDelete,
                  tooltip: 'Delete',
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _MiniChip extends StatelessWidget {
  const _MiniChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 11, color: kTextSecondary),
        const SizedBox(width: 3),
        Text(label,
            style: const TextStyle(
                fontSize: 11, color: kTextSecondary)),
      ],
    );
  }
}

/// Draws a simple green football field as a placeholder thumbnail.
class _FieldThumb extends StatelessWidget {
  const _FieldThumb({required this.plan});
  final TrainingPlan plan;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      painter: _FieldThumbPainter(),
      child: Container(
        color: Colors.transparent,
        child: Center(
          child: Icon(
            Icons.sports_soccer,
            color: Colors.white.withValues(alpha: 0.6),
            size: 28,
          ),
        ),
      ),
    );
  }
}

class _FieldThumbPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = const Color(0xFF2D7A2D);
    canvas.drawRect(Offset.zero & size, paint);

    final linePaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.35)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;

    // Outer border
    canvas.drawRect(
      Rect.fromLTRB(6, 6, size.width - 6, size.height - 6),
      linePaint,
    );
    // Centre line
    canvas.drawLine(
      Offset(size.width / 2, 6),
      Offset(size.width / 2, size.height - 6),
      linePaint,
    );
    // Centre circle
    canvas.drawCircle(
      Offset(size.width / 2, size.height / 2),
      size.width * 0.15,
      linePaint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
