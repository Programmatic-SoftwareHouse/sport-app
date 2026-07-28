import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:iconsax/iconsax.dart';
import 'package:nadina/app/scaffold_key.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/config/app_config.dart';
import 'package:nadina/core/providers/session_provider.dart';

class AppShell extends ConsumerStatefulWidget {
  const AppShell({super.key, required this.child, required this.location});
  final Widget child;
  final String location;

  @override
  ConsumerState<AppShell> createState() => _AppShellState();
}

class _AppShellState extends ConsumerState<AppShell> {
  int _currentIndex = 0;

  static const _tabs = [
    _Tab(label: 'Dashboard', icon: Iconsax.element_3, activeIcon: Iconsax.element_4, path: '/'),
    _Tab(label: 'Matches', icon: Iconsax.cup, activeIcon: Iconsax.cup1, path: '/matches'),
    _Tab(label: 'Calendar', icon: Iconsax.calendar_1, activeIcon: Iconsax.calendar_2, path: '/calendar'),
    _Tab(label: 'Chats', icon: Iconsax.message, activeIcon: Iconsax.message1, path: '/chats'),
    _Tab(label: 'Profile', icon: Iconsax.profile_circle, activeIcon: Iconsax.profile_circle1, path: '/profile'),
  ];

  @override
  void didUpdateWidget(AppShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    _updateIndex();
  }

  @override
  void initState() {
    super.initState();
    _updateIndex();
  }

  void _updateIndex() {
    final loc = widget.location;
    for (int i = 0; i < _tabs.length; i++) {
      if (loc == _tabs[i].path ||
          (i != 0 && loc.startsWith(_tabs[i].path))) {
        if (_currentIndex != i) setState(() => _currentIndex = i);
        return;
      }
    }
    if (_currentIndex != 0) setState(() => _currentIndex = 0);
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubName = AppConfig.clubName;

    return Scaffold(
      key: appScaffoldKey,
      drawer: _AppDrawer(session: session, clubName: clubName),
      body: widget.child,
      bottomNavigationBar: _BottomBar(
        currentIndex: _currentIndex,
        tabs: _tabs,
        onTap: (i) {
          setState(() => _currentIndex = i);
          context.go(_tabs[i].path);
        },
      ),
    );
  }
}

class _Tab {
  const _Tab({
    required this.label,
    required this.icon,
    required this.activeIcon,
    required this.path,
  });
  final String label;
  final IconData icon;
  final IconData activeIcon;
  final String path;
}

class _BottomBar extends StatelessWidget {
  const _BottomBar({
    required this.currentIndex,
    required this.tabs,
    required this.onTap,
  });
  final int currentIndex;
  final List<_Tab> tabs;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: kCard,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 20,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        child: SizedBox(
          height: 62,
          child: Row(
            children: List.generate(tabs.length, (i) {
              final tab = tabs[i];
              final isActive = currentIndex == i;
              return Expanded(
                child: GestureDetector(
                  onTap: () => onTap(i),
                  behavior: HitTestBehavior.opaque,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 4),
                          decoration: BoxDecoration(
                            color: isActive
                                ? kPrimary.withValues(alpha: 0.1)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Icon(
                            isActive ? tab.activeIcon : tab.icon,
                            size: 22,
                            color: isActive ? kPrimary : kTextSecondary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          tab.label,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: isActive
                                ? FontWeight.w600
                                : FontWeight.w400,
                            color: isActive ? kPrimary : kTextSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }
}

class _AppDrawer extends ConsumerWidget {
  const _AppDrawer({required this.session, required this.clubName});
  final SessionState session;
  final String clubName;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Drawer(
      child: Column(
        children: [
          // Header
          Container(
            width: double.infinity,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [kNavyDark, kNavyMid, kNavyLight],
              ),
            ),
            padding: EdgeInsets.fromLTRB(
                20, MediaQuery.of(context).padding.top + 20, 20, 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Iconsax.shield_tick,
                      color: Colors.white, size: 24),
                ),
                const SizedBox(height: 12),
                Text(
                  clubName,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  session.userDisplayName ?? session.userName ?? 'Nadina',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.6),
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ),

          // Menu items
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 8),
              children: [
                _DrawerSection(title: 'Main', items: [
                  _DrawerItem(
                    icon: Iconsax.element_3,
                    label: 'Dashboard',
                    path: '/',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.cup,
                    label: 'Matches',
                    path: '/matches',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.calendar_1,
                    label: 'Calendar',
                    path: '/calendar',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.message,
                    label: 'Chats',
                    path: '/chats',
                    context: context,
                  ),
                ]),
                _DrawerSection(title: 'Club', items: [
                  _DrawerItem(
                    icon: Iconsax.shield,
                    label: 'Club Overview',
                    path: '/clubs',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.people,
                    label: 'Members',
                    path: '/members',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.shield_tick,
                    label: 'Roles',
                    path: '/roles',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.document_text,
                    label: 'Lobby',
                    path: '/lobby',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.medal,
                    label: 'Tournaments',
                    path: '/tournaments',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.profile_2user,
                    label: 'Teams',
                    path: '/teams',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.people,
                    label: 'Groups',
                    path: '/groups',
                    context: context,
                  ),
                ]),
                _DrawerSection(title: 'Content', items: [
                  _DrawerItem(
                    icon: Iconsax.document_text,
                    label: 'Posts',
                    path: '/posts',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.activity,
                    label: 'Training Library',
                    path: '/training',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.personalcard,
                    label: 'Contacts',
                    path: '/contacts',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.buildings_2,
                    label: 'Resources',
                    path: '/resources',
                    context: context,
                  ),
                ]),
                _DrawerSection(title: 'Account', items: [
                  _DrawerItem(
                    icon: Iconsax.card,
                    label: 'Payments',
                    path: '/payments',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.setting_2,
                    label: 'Settings',
                    path: '/settings',
                    context: context,
                  ),
                  _DrawerItem(
                    icon: Iconsax.profile_circle,
                    label: 'Profile',
                    path: '/profile',
                    context: context,
                  ),
                ]),
              ],
            ),
          ),

          // Logout
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: ListTile(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              tileColor: kSecondary.withValues(alpha: 0.06),
              leading: const Icon(Iconsax.logout, color: kSecondary),
              title: const Text(
                'Sign Out',
                style: TextStyle(
                    color: kSecondary, fontWeight: FontWeight.w600),
              ),
              onTap: () async {
                Navigator.pop(context);
                await ref.read(sessionProvider.notifier).clearSession();
                if (context.mounted) context.go('/login');
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _DrawerSection extends StatelessWidget {
  const _DrawerSection({required this.title, required this.items});
  final String title;
  final List<Widget> items;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 6),
          child: Text(
            title.toUpperCase(),
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: kTextSecondary,
              letterSpacing: 1,
            ),
          ),
        ),
        ...items,
      ],
    );
  }
}

class _DrawerItem extends StatelessWidget {
  const _DrawerItem({
    required this.icon,
    required this.label,
    required this.path,
    required this.context,
  });
  final IconData icon;
  final String label;
  final String path;
  final BuildContext context;

  @override
  Widget build(BuildContext _) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
      child: ListTile(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        leading: Icon(icon, size: 20),
        title: Text(
          label,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
        ),
        onTap: () {
          Navigator.pop(context);
          context.go(path);
        },
        dense: true,
      ),
    );
  }
}
