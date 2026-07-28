import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _calendarEventsProvider =
    FutureProvider.autoDispose.family<List, String>((ref, clubId) async {
  final res = await apiClient.get(Endpoints.calendar.events(clubId));
  final data = res.data;
  if (data is Map) {
    final d = data['data'];
    if (d is List) return d;
    if (d is Map) return d['items'] as List? ?? [];
  }
  return [];
});

/// Visual metadata shared across the calendar feature.
const Map<String, Color> kEventTypeColors = {
  'Game': Color(0xFF3B82F6),
  'Practice': Color(0xFF10B981),
  'Meeting': Color(0xFF8B5CF6),
  'Camp': Color(0xFFF97316),
  'Cup': Color(0xFFEAB308),
};

const Map<String, IconData> kEventTypeIcons = {
  'Game': Icons.sports_soccer_outlined,
  'Practice': Icons.fitness_center_outlined,
  'Meeting': Icons.groups_outlined,
  'Camp': Icons.outdoor_grill_outlined,
  'Cup': Icons.emoji_events_outlined,
};

Color _colorForType(String? type) => kEventTypeColors[type] ?? kTextSecondary;

IconData _iconForType(String? type) =>
    kEventTypeIcons[type] ?? Icons.event_outlined;

DateTime? _eventStart(Map e) {
  final dt = e['startsAtUtc'] ?? e['startsAt'];
  if (dt == null) return null;
  return DateTime.tryParse(dt.toString())?.toLocal();
}

DateTime? _eventEnd(Map e) {
  final dt = e['endsAtUtc'] ?? e['endsAt'];
  if (dt == null) return null;
  return DateTime.tryParse(dt.toString())?.toLocal();
}

String _dayKey(DateTime d) => '${d.year}-${d.month}-${d.day}';

bool _sameDay(DateTime a, DateTime b) =>
    a.year == b.year && a.month == b.month && a.day == b.day;

/// Monday-based start of the week (time stripped).
DateTime _startOfWeek(DateTime d) {
  final day = DateTime(d.year, d.month, d.day);
  return day.subtract(Duration(days: day.weekday - 1));
}

enum _CalendarView { week, agenda }

class CalendarPage extends ConsumerStatefulWidget {
  const CalendarPage({super.key});

  @override
  ConsumerState<CalendarPage> createState() => _CalendarPageState();
}

class _CalendarPageState extends ConsumerState<CalendarPage> {
  // Page 10000 represents the current week; offsets navigate weeks.
  static const int _basePage = 10000;
  late final PageController _pageController =
      PageController(initialPage: _basePage);

  late final DateTime _currentWeekStart = _startOfWeek(DateTime.now());

  DateTime _selected = DateTime.now();
  late DateTime _focusedWeek = _currentWeekStart;
  _CalendarView _view = _CalendarView.week;
  String? _typeFilter; // null = all types

  DateTime _weekStartForPage(int page) =>
      _currentWeekStart.add(Duration(days: 7 * (page - _basePage)));

  bool get _isCurrentWeek => _sameDay(_focusedWeek, _currentWeekStart);

  void _goToToday() {
    final now = DateTime.now();
    setState(() {
      _selected = now;
      _focusedWeek = _currentWeekStart;
    });
    if (_pageController.hasClients) {
      _pageController.animateToPage(
        _basePage,
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeOutCubic,
      );
    }
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Calendar'),
        actions: [
          _ViewToggle(
            view: _view,
            onChanged: (v) => setState(() => _view = v),
          ),
          IconButton(
            tooltip: 'Jump to today',
            icon: const Icon(Icons.today_outlined),
            onPressed: _goToToday,
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.calendar_today_outlined,
              title: 'No club selected',
              subtitle: 'Select a club to view calendar events.',
            )
          : _CalendarBody(
              clubId: clubId,
              selected: _selected,
              focusedWeek: _focusedWeek,
              isCurrentWeek: _isCurrentWeek,
              view: _view,
              typeFilter: _typeFilter,
              pageController: _pageController,
              weekStartForPage: _weekStartForPage,
              onDaySelected: (day) => setState(() => _selected = day),
              onPageChanged: (page) =>
                  setState(() => _focusedWeek = _weekStartForPage(page)),
              onPrevWeek: () => _pageController.previousPage(
                duration: const Duration(milliseconds: 300),
                curve: Curves.easeOutCubic,
              ),
              onNextWeek: () => _pageController.nextPage(
                duration: const Duration(milliseconds: 300),
                curve: Curves.easeOutCubic,
              ),
              onBackToCurrentWeek: _goToToday,
              onTypeFilterChanged: (t) => setState(() => _typeFilter = t),
            ),
    );
  }
}

class _CalendarBody extends ConsumerWidget {
  const _CalendarBody({
    required this.clubId,
    required this.selected,
    required this.focusedWeek,
    required this.isCurrentWeek,
    required this.view,
    required this.typeFilter,
    required this.pageController,
    required this.weekStartForPage,
    required this.onDaySelected,
    required this.onPageChanged,
    required this.onPrevWeek,
    required this.onNextWeek,
    required this.onBackToCurrentWeek,
    required this.onTypeFilterChanged,
  });

  final String clubId;
  final DateTime selected;
  final DateTime focusedWeek;
  final bool isCurrentWeek;
  final _CalendarView view;
  final String? typeFilter;
  final PageController pageController;
  final DateTime Function(int) weekStartForPage;
  final ValueChanged<DateTime> onDaySelected;
  final ValueChanged<int> onPageChanged;
  final VoidCallback onPrevWeek;
  final VoidCallback onNextWeek;
  final VoidCallback onBackToCurrentWeek;
  final ValueChanged<String?> onTypeFilterChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final eventsAsync = ref.watch(_calendarEventsProvider(clubId));

    return eventsAsync.when(
      loading: () => const LoadingWidget(message: 'Loading events...'),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load events',
        onRetry: () => ref.invalidate(_calendarEventsProvider(clubId)),
      ),
      data: (events) {
        final typedEvents = events.whereType<Map>().toList();

        // Apply type filter.
        final filtered = typeFilter == null
            ? typedEvents
            : typedEvents
                .where((e) => e['eventType']?.toString() == typeFilter)
                .toList();

        // Which event types actually exist (for filter chips).
        final availableTypes = <String>{};
        for (final e in typedEvents) {
          final t = e['eventType']?.toString();
          if (t != null && t.isNotEmpty) availableTypes.add(t);
        }

        return Column(
          children: [
            if (availableTypes.isNotEmpty)
              _FilterBar(
                types: availableTypes,
                selected: typeFilter,
                onChanged: onTypeFilterChanged,
              ),
            Expanded(
              child: view == _CalendarView.week
                  ? _WeekView(
                      filtered: filtered,
                      selected: selected,
                      focusedWeek: focusedWeek,
                      isCurrentWeek: isCurrentWeek,
                      pageController: pageController,
                      weekStartForPage: weekStartForPage,
                      onDaySelected: onDaySelected,
                      onPageChanged: onPageChanged,
                      onPrevWeek: onPrevWeek,
                      onNextWeek: onNextWeek,
                      onBackToCurrentWeek: onBackToCurrentWeek,
                      onOpenEvent: (e) =>
                          context.push('/calendar/event', extra: e),
                    )
                  : _AgendaView(
                      filtered: filtered,
                      onOpenEvent: (e) =>
                          context.push('/calendar/event', extra: e),
                    ),
            ),
          ],
        );
      },
    );
  }
}

class _ViewToggle extends StatelessWidget {
  const _ViewToggle({required this.view, required this.onChanged});
  final _CalendarView view;
  final ValueChanged<_CalendarView> onChanged;

  @override
  Widget build(BuildContext context) {
    final isWeek = view == _CalendarView.week;
    return IconButton(
      tooltip: isWeek ? 'Switch to agenda' : 'Switch to week',
      icon: Icon(isWeek
          ? Icons.view_agenda_outlined
          : Icons.calendar_view_week_outlined),
      onPressed: () =>
          onChanged(isWeek ? _CalendarView.agenda : _CalendarView.week),
    );
  }
}

class _FilterBar extends StatelessWidget {
  const _FilterBar({
    required this.types,
    required this.selected,
    required this.onChanged,
  });
  final Set<String> types;
  final String? selected;
  final ValueChanged<String?> onChanged;

  @override
  Widget build(BuildContext context) {
    final sorted = types.toList()..sort();
    return Container(
      color: kCard,
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      child: SizedBox(
        height: 34,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: sorted.length + 1,
          separatorBuilder: (_, __) => const SizedBox(width: 8),
          itemBuilder: (_, i) {
            if (i == 0) {
              return _FilterChip(
                label: 'All',
                color: kPrimary,
                selected: selected == null,
                onTap: () => onChanged(null),
              );
            }
            final type = sorted[i - 1];
            return _FilterChip(
              label: type,
              color: _colorForType(type),
              icon: _iconForType(type),
              selected: selected == type,
              onTap: () => onChanged(type),
            );
          },
        ),
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.color,
    required this.selected,
    required this.onTap,
    this.icon,
  });
  final String label;
  final Color color;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 14),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? color : color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: selected ? color : color.withValues(alpha: 0.25),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, size: 14, color: selected ? Colors.white : color),
              const SizedBox(width: 6),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: selected ? Colors.white : color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _WeekView extends StatelessWidget {
  const _WeekView({
    required this.filtered,
    required this.selected,
    required this.focusedWeek,
    required this.isCurrentWeek,
    required this.pageController,
    required this.weekStartForPage,
    required this.onDaySelected,
    required this.onPageChanged,
    required this.onPrevWeek,
    required this.onNextWeek,
    required this.onBackToCurrentWeek,
    required this.onOpenEvent,
  });

  final List<Map> filtered;
  final DateTime selected;
  final DateTime focusedWeek;
  final bool isCurrentWeek;
  final PageController pageController;
  final DateTime Function(int) weekStartForPage;
  final ValueChanged<DateTime> onDaySelected;
  final ValueChanged<int> onPageChanged;
  final VoidCallback onPrevWeek;
  final VoidCallback onNextWeek;
  final VoidCallback onBackToCurrentWeek;
  final ValueChanged<Map> onOpenEvent;

  @override
  Widget build(BuildContext context) {
    // Map day -> list of event-type colors (for dots).
    final dayColors = <String, List<Color>>{};
    for (final e in filtered) {
      final d = _eventStart(e);
      if (d == null) continue;
      dayColors
          .putIfAbsent(_dayKey(d), () => [])
          .add(_colorForType(e['eventType']?.toString()));
    }

    final eventsForDay = filtered.where((e) {
      final d = _eventStart(e);
      return d != null && _sameDay(d, selected);
    }).toList()
      ..sort((a, b) {
        final da = _eventStart(a);
        final db = _eventStart(b);
        if (da == null || db == null) return 0;
        return da.compareTo(db);
      });

    return Column(
      children: [
        Container(
          decoration: const BoxDecoration(
            color: kCard,
            boxShadow: [
              BoxShadow(
                color: Color(0x0A1E2F52),
                blurRadius: 12,
                offset: Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            children: [
              _WeekHeader(
                focusedWeek: focusedWeek,
                onPrev: onPrevWeek,
                onNext: onNextWeek,
              ),
              SizedBox(
                height: 86,
                child: PageView.builder(
                  controller: pageController,
                  onPageChanged: onPageChanged,
                  itemBuilder: (_, page) {
                    final weekStart = weekStartForPage(page);
                    return Padding(
                      padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
                      child: _WeekRow(
                        weekStart: weekStart,
                        selected: selected,
                        dayColors: dayColors,
                        onDayTap: onDaySelected,
                      ),
                    );
                  },
                ),
              ),
              _CurrentWeekBanner(
                visible: !isCurrentWeek,
                onTap: onBackToCurrentWeek,
              ),
            ],
          ),
        ),
        Expanded(
          child: _SelectedDayPanel(
            selected: selected,
            events: eventsForDay,
            onOpenEvent: onOpenEvent,
          ),
        ),
      ],
    );
  }
}

class _WeekHeader extends StatelessWidget {
  const _WeekHeader({
    required this.focusedWeek,
    required this.onPrev,
    required this.onNext,
  });
  final DateTime focusedWeek;
  final VoidCallback onPrev;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    final weekEnd = focusedWeek.add(const Duration(days: 6));
    // Build a friendly week range label.
    final String range;
    if (focusedWeek.month == weekEnd.month) {
      range =
          '${DateFormat('MMMM').format(focusedWeek)} ${focusedWeek.day} – ${weekEnd.day}';
    } else if (focusedWeek.year == weekEnd.year) {
      range =
          '${DateFormat('MMM d').format(focusedWeek)} – ${DateFormat('MMM d').format(weekEnd)}';
    } else {
      range =
          '${DateFormat('MMM d, yyyy').format(focusedWeek)} – ${DateFormat('MMM d, yyyy').format(weekEnd)}';
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 12, 8, 8),
      child: Row(
        children: [
          _RoundIconButton(icon: Icons.chevron_left_rounded, onTap: onPrev),
          Expanded(
            child: Column(
              children: [
                Text(
                  range,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: kTextPrimary,
                  ),
                ),
                Text(
                  DateFormat('yyyy').format(focusedWeek),
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                    color: kTextSecondary,
                  ),
                ),
              ],
            ),
          ),
          _RoundIconButton(icon: Icons.chevron_right_rounded, onTap: onNext),
        ],
      ),
    );
  }
}

class _RoundIconButton extends StatelessWidget {
  const _RoundIconButton({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: kSurface,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Icon(icon, size: 24, color: kPrimary),
        ),
      ),
    );
  }
}

/// A single swipeable week: 7 day cells in a row.
class _WeekRow extends StatelessWidget {
  const _WeekRow({
    required this.weekStart,
    required this.selected,
    required this.dayColors,
    required this.onDayTap,
  });
  final DateTime weekStart;
  final DateTime selected;
  final Map<String, List<Color>> dayColors;
  final ValueChanged<DateTime> onDayTap;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    return Row(
      children: List.generate(7, (i) {
        final day = DateTime(
            weekStart.year, weekStart.month, weekStart.day + i);
        return Expanded(
          child: _DayCell(
            day: day,
            isToday: _sameDay(day, now),
            isSelected: _sameDay(day, selected),
            isWeekend: i >= 5,
            eventColors: dayColors[_dayKey(day)] ?? const [],
            onTap: () => onDayTap(day),
          ),
        );
      }),
    );
  }
}

class _DayCell extends StatelessWidget {
  const _DayCell({
    required this.day,
    required this.isToday,
    required this.isSelected,
    required this.isWeekend,
    required this.eventColors,
    required this.onTap,
  });
  final DateTime day;
  final bool isToday;
  final bool isSelected;
  final bool isWeekend;
  final List<Color> eventColors;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final Color numberColor = isSelected
        ? Colors.white
        : isToday
            ? kPrimary
            : kTextPrimary;
    final Color labelColor = isSelected
        ? Colors.white70
        : isWeekend
            ? kSecondary.withValues(alpha: 0.8)
            : kTextSecondary;

    final dots = eventColors.toSet().take(3).toList();

    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 3),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeOut,
          decoration: BoxDecoration(
            gradient: isSelected
                ? const LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [kPrimary, kNavyLight],
                  )
                : null,
            color: isSelected
                ? null
                : isToday
                    ? kPrimary.withValues(alpha: 0.10)
                    : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            border: isToday && !isSelected
                ? Border.all(color: kPrimary.withValues(alpha: 0.4))
                : null,
            boxShadow: isSelected
                ? [
                    BoxShadow(
                      color: kPrimary.withValues(alpha: 0.35),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    ),
                  ]
                : null,
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                DateFormat('EEE').format(day).toUpperCase(),
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.2,
                  color: labelColor,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                '${day.day}',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: numberColor,
                ),
              ),
              const SizedBox(height: 6),
              SizedBox(
                height: 6,
                child: dots.isEmpty
                    ? null
                    : Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: dots
                            .map((c) => Container(
                                  width: 5,
                                  height: 5,
                                  margin: const EdgeInsets.symmetric(
                                      horizontal: 1.5),
                                  decoration: BoxDecoration(
                                    color: isSelected ? Colors.white : c,
                                    shape: BoxShape.circle,
                                  ),
                                ))
                            .toList(),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Animated "back to current week" pill shown only when off the current week.
class _CurrentWeekBanner extends StatelessWidget {
  const _CurrentWeekBanner({required this.visible, required this.onTap});
  final bool visible;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AnimatedSize(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOut,
      child: visible
          ? Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              child: SizedBox(
                width: double.infinity,
                child: Material(
                  color: kPrimary.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: onTap,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: const [
                          Icon(Icons.keyboard_return_rounded,
                              size: 16, color: kPrimary),
                          SizedBox(width: 8),
                          Text(
                            'Back to current week',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: kPrimary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            )
          : const SizedBox(width: double.infinity),
    );
  }
}

class _SelectedDayPanel extends StatelessWidget {
  const _SelectedDayPanel({
    required this.selected,
    required this.events,
    required this.onOpenEvent,
  });
  final DateTime selected;
  final List<Map> events;
  final ValueChanged<Map> onOpenEvent;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Row(
            children: [
              Text(
                DateFormat('EEEE, MMMM d').format(selected),
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: kTextPrimary,
                ),
              ),
              const Spacer(),
              if (events.isNotEmpty)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: kPrimary.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    '${events.length} ${events.length == 1 ? 'event' : 'events'}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: kPrimary,
                    ),
                  ),
                ),
            ],
          ),
        ),
        Expanded(
          child: events.isEmpty
              ? const EmptyStateWidget(
                  icon: Icons.event_available_outlined,
                  title: 'Nothing scheduled',
                  subtitle: 'There are no events on this day.',
                )
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  itemCount: events.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (_, i) => _EventCard(
                    event: events[i],
                    onTap: () => onOpenEvent(events[i]),
                  ),
                ),
        ),
      ],
    );
  }
}

class _AgendaView extends StatelessWidget {
  const _AgendaView({required this.filtered, required this.onOpenEvent});
  final List<Map> filtered;
  final ValueChanged<Map> onOpenEvent;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);

    // Upcoming events (today onward), sorted ascending.
    final upcoming = filtered.where((e) {
      final d = _eventStart(e);
      return d != null && !d.isBefore(today);
    }).toList()
      ..sort((a, b) => _eventStart(a)!.compareTo(_eventStart(b)!));

    if (upcoming.isEmpty) {
      return const EmptyStateWidget(
        icon: Icons.event_note_outlined,
        title: 'No upcoming events',
        subtitle: 'New events will show up here automatically.',
      );
    }

    // Group by day.
    final groups = <String, List<Map>>{};
    final groupDates = <String, DateTime>{};
    for (final e in upcoming) {
      final d = _eventStart(e)!;
      final key = _dayKey(d);
      groups.putIfAbsent(key, () => []).add(e);
      groupDates[key] = DateTime(d.year, d.month, d.day);
    }
    final keys = groups.keys.toList()
      ..sort((a, b) => groupDates[a]!.compareTo(groupDates[b]!));

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      itemCount: keys.length,
      itemBuilder: (_, gi) {
        final key = keys[gi];
        final date = groupDates[key]!;
        final dayEvents = groups[key]!;
        final isToday = _sameDay(date, now);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: EdgeInsets.only(top: gi == 0 ? 0 : 20, bottom: 10),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    decoration: BoxDecoration(
                      color: isToday ? kPrimary : kCard,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: isToday ? kPrimary : kBorder,
                      ),
                    ),
                    child: Column(
                      children: [
                        Text(
                          DateFormat('EEE').format(date).toUpperCase(),
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: isToday ? Colors.white70 : kTextSecondary,
                          ),
                        ),
                        Text(
                          DateFormat('d').format(date),
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: isToday ? Colors.white : kTextPrimary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    isToday
                        ? 'Today'
                        : DateFormat('MMMM yyyy').format(date),
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: kTextPrimary,
                    ),
                  ),
                ],
              ),
            ),
            ...dayEvents.map((e) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: _EventCard(
                    event: e,
                    onTap: () => onOpenEvent(e),
                  ),
                )),
          ],
        );
      },
    );
  }
}

class _EventCard extends StatelessWidget {
  const _EventCard({required this.event, this.onTap});
  final Map event;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final title = event['title']?.toString() ?? 'Untitled';
    final type = event['eventType']?.toString() ?? 'Other';
    final color = _colorForType(type);
    final icon = _iconForType(type);
    final start = _eventStart(event);
    final end = _eventEnd(event);
    final location = event['location']?.toString();
    final description = event['description']?.toString();

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          decoration: BoxDecoration(
            color: kCard,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: kBorder),
            boxShadow: const [
              BoxShadow(
                color: Color(0x081E2F52),
                blurRadius: 8,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Colored accent rail.
                Container(
                  width: 5,
                  decoration: BoxDecoration(
                    color: color,
                    borderRadius: const BorderRadius.horizontal(
                        left: Radius.circular(16)),
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: color.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(icon, size: 22, color: color),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: color.withValues(alpha: 0.1),
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: Text(
                                      type,
                                      style: TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w700,
                                        color: color,
                                      ),
                                    ),
                                  ),
                                  const Spacer(),
                                  if (start != null)
                                    Text(
                                      DateFormat('h:mm a').format(start),
                                      style: const TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                        color: kTextPrimary,
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text(
                                title,
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  color: kTextPrimary,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              if (description != null &&
                                  description.isNotEmpty) ...[
                                const SizedBox(height: 3),
                                Text(
                                  description,
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    color: kTextSecondary,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  if (start != null && end != null) ...[
                                    const Icon(Icons.access_time_rounded,
                                        size: 13, color: kTextSecondary),
                                    const SizedBox(width: 4),
                                    Text(
                                      '${DateFormat('h:mm a').format(start)} – ${DateFormat('h:mm a').format(end)}',
                                      style: const TextStyle(
                                        fontSize: 11.5,
                                        color: kTextSecondary,
                                      ),
                                    ),
                                  ],
                                  if (location != null &&
                                      location.isNotEmpty) ...[
                                    if (start != null && end != null)
                                      const SizedBox(width: 12),
                                    const Icon(Icons.place_outlined,
                                        size: 13, color: kTextSecondary),
                                    const SizedBox(width: 4),
                                    Expanded(
                                      child: Text(
                                        location,
                                        style: const TextStyle(
                                          fontSize: 11.5,
                                          color: kTextSecondary,
                                        ),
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
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
