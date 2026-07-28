import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/features/calendar/pages/calendar_page.dart';

class EventDetailPage extends StatelessWidget {
  const EventDetailPage({super.key, required this.event});
  final Map event;

  @override
  Widget build(BuildContext context) {
    final title = event['title']?.toString() ?? 'Untitled';
    final type = event['eventType']?.toString() ?? 'Other';
    final color = kEventTypeColors[type] ?? kTextSecondary;
    final icon = kEventTypeIcons[type] ?? Icons.event_outlined;

    final startsAt = event['startsAtUtc'] ?? event['startsAt'];
    final endsAt = event['endsAtUtc'] ?? event['endsAt'];
    DateTime? start = startsAt != null
        ? DateTime.tryParse(startsAt.toString())?.toLocal()
        : null;
    DateTime? end = endsAt != null
        ? DateTime.tryParse(endsAt.toString())?.toLocal()
        : null;

    final location = event['location']?.toString();
    final description = event['description']?.toString();
    final notes = event['notes']?.toString();
    final organizer = event['organizer']?.toString() ??
        event['createdBy']?.toString();

    return Scaffold(
      backgroundColor: kBackground,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 200,
            pinned: true,
            backgroundColor: color,
            iconTheme: const IconThemeData(color: Colors.white),
            leading: IconButton(
              icon: const Icon(Icons.arrow_back),
              onPressed: () => context.pop(),
            ),
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      color,
                      color.withValues(alpha: 0.7),
                    ],
                  ),
                ),
                child: SafeArea(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const SizedBox(height: 40),
                      Container(
                        width: 72,
                        height: 72,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(icon, size: 36, color: Colors.white),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 5),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                              color: Colors.white.withValues(alpha: 0.4)),
                        ),
                        child: Text(
                          type,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Title
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      color: kTextPrimary,
                      height: 1.2,
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Date & Time card
                  if (start != null) ...[
                    _InfoCard(
                      children: [
                        _InfoRow(
                          icon: Icons.calendar_today_outlined,
                          iconColor: color,
                          label: 'Date',
                          value: DateFormat('EEEE, MMMM d, y').format(start),
                        ),
                        const Divider(height: 20),
                        _InfoRow(
                          icon: Icons.access_time_outlined,
                          iconColor: color,
                          label: 'Time',
                          value: end != null
                              ? '${DateFormat('h:mm a').format(start)} – ${DateFormat('h:mm a').format(end)}'
                              : DateFormat('h:mm a').format(start),
                        ),
                        if (end != null) ...[
                          const Divider(height: 20),
                          _InfoRow(
                            icon: Icons.timelapse_outlined,
                            iconColor: color,
                            label: 'Duration',
                            value: _formatDuration(start, end),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 12),
                  ],

                  // Location card
                  if (location != null && location.isNotEmpty) ...[
                    _InfoCard(
                      children: [
                        _InfoRow(
                          icon: Icons.place_outlined,
                          iconColor: color,
                          label: 'Location',
                          value: location,
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                  ],

                  // Organizer card
                  if (organizer != null && organizer.isNotEmpty) ...[
                    _InfoCard(
                      children: [
                        _InfoRow(
                          icon: Icons.person_outline,
                          iconColor: color,
                          label: 'Organizer',
                          value: organizer,
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                  ],

                  // Description card
                  if (description != null && description.isNotEmpty) ...[
                    _SectionCard(
                      icon: Icons.description_outlined,
                      iconColor: color,
                      title: 'Description',
                      content: description,
                    ),
                    const SizedBox(height: 12),
                  ],

                  // Notes card
                  if (notes != null && notes.isNotEmpty) ...[
                    _SectionCard(
                      icon: Icons.notes_outlined,
                      iconColor: color,
                      title: 'Notes',
                      content: notes,
                    ),
                    const SizedBox(height: 12),
                  ],

                  const SizedBox(height: 16),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _formatDuration(DateTime start, DateTime end) {
    final diff = end.difference(start);
    if (diff.inMinutes < 60) return '${diff.inMinutes} min';
    final hours = diff.inHours;
    final minutes = diff.inMinutes % 60;
    if (minutes == 0) return '$hours h';
    return '$hours h $minutes min';
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: children,
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({
    required this.icon,
    required this.iconColor,
    required this.label,
    required this.value,
  });
  final IconData icon;
  final Color iconColor;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            color: iconColor.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, size: 18, color: iconColor),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w500,
                  color: kTextSecondary,
                  letterSpacing: 0.3,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: kTextPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.content,
  });
  final IconData icon;
  final Color iconColor;
  final String title;
  final String content;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: iconColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(icon, size: 18, color: iconColor),
              ),
              const SizedBox(width: 12),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: kTextPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            content,
            style: const TextStyle(
              fontSize: 14,
              color: kTextSecondary,
              height: 1.6,
            ),
          ),
        ],
      ),
    );
  }
}
