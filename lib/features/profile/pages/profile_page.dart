import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/features/profile/providers/profile_image_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _profileProvider = FutureProvider.autoDispose<Map>((ref) async {
  final res = await apiClient.get(Endpoints.profile.me);
  final data = res.data;
  return (data is Map ? (data['data'] ?? data) : {}) as Map;
});

class ProfilePage extends ConsumerWidget {
  const ProfilePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profileAsync = ref.watch(_profileProvider);
    final localImage = ref.watch(profileImageProvider);

    return Scaffold(
      backgroundColor: kBackground,
      body: profileAsync.when(
        loading: () =>
            const LoadingWidget(message: 'Loading profile...'),
        error: (e, _) => Scaffold(
          appBar: AppBar(title: const Text('Profile')),
          body: ErrorWidget2(
            message: 'Failed to load profile',
            onRetry: () => ref.invalidate(_profileProvider),
          ),
        ),
        data: (profile) {
          final displayName =
              profile['displayName']?.toString() ??
                  profile['fullName']?.toString();
          final userName = profile['userName']?.toString();
          final email = profile['email']?.toString();
          final phone = profile['phone']?.toString() ??
              profile['phoneNumber']?.toString();
          final avatarUrl = profile['avatarUrl']?.toString() ??
              profile['profileImageUrl']?.toString();
          final initials = _getInitials(displayName ?? userName);
          final ImageProvider? avatarImage = localImage != null
              ? FileImage(localImage)
              : (avatarUrl != null
                  ? NetworkImage(avatarUrl) as ImageProvider
                  : null);

          return CustomScrollView(
            slivers: [
              SliverAppBar(
                expandedHeight: 280,
                pinned: true,
                backgroundColor: kNavyDark,
                iconTheme: const IconThemeData(color: Colors.white),
                leading: const MenuButton(),
                actions: [
                  IconButton(
                    icon: const Icon(Icons.edit_outlined),
                    onPressed: () => context.go('/profile/edit'),
                  ),
                ],
                flexibleSpace: FlexibleSpaceBar(
                  background: Container(
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [kNavyDark, kNavyMid, kNavyLight],
                      ),
                    ),
                    child: SafeArea(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(height: 48),
                          CircleAvatar(
                            radius: 44,
                            backgroundColor:
                                Colors.white.withValues(alpha: 0.15),
                            backgroundImage: avatarImage,
                            child: avatarImage == null
                                ? Text(
                                    initials,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 28,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  )
                                : null,
                          ),
                          const SizedBox(height: 12),
                          if (displayName != null)
                            Text(
                              displayName,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 20,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          if (userName != null)
                            Text(
                              '@$userName',
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.6),
                                fontSize: 14,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),

              SliverPadding(
                padding: const EdgeInsets.all(16),
                sliver: SliverList(
                  delegate: SliverChildListDelegate([
                    // Info card
                    Container(
                      decoration: BoxDecoration(
                        color: kCard,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: kBorder),
                      ),
                      child: Column(
                        children: [
                          if (email != null)
                            _ProfileInfoTile(
                              icon: Icons.email_outlined,
                              label: 'Email',
                              value: email,
                            ),
                          if (phone != null) ...[
                            const Divider(height: 1, indent: 56),
                            _ProfileInfoTile(
                              icon: Icons.phone_outlined,
                              label: 'Phone',
                              value: phone,
                            ),
                          ],
                          if (userName != null) ...[
                            const Divider(height: 1, indent: 56),
                            _ProfileInfoTile(
                              icon: Icons.person_outline,
                              label: 'Username',
                              value: userName,
                            ),
                          ],
                        ],
                      ),
                    ),

                    const SizedBox(height: 16),

                    // Actions
                    Container(
                      decoration: BoxDecoration(
                        color: kCard,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: kBorder),
                      ),
                      child: Column(
                        children: [
                          _ActionTile(
                            icon: Icons.edit_outlined,
                            label: 'Edit Profile',
                            onTap: () => context.go('/profile/edit'),
                          ),
                          const Divider(height: 1, indent: 56),
                          _ActionTile(
                            icon: Icons.payment_outlined,
                            label: 'Payments',
                            onTap: () => context.go('/payments'),
                          ),
                          const Divider(height: 1, indent: 56),
                          _ActionTile(
                            icon: Icons.settings_outlined,
                            label: 'Settings',
                            onTap: () => context.go('/settings'),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 16),

                    // Logout
                    Container(
                      decoration: BoxDecoration(
                        color: kCard,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: kBorder),
                      ),
                      child: _ActionTile(
                        icon: Icons.logout,
                        label: 'Sign Out',
                        color: kSecondary,
                        onTap: () async {
                          await ref
                              .read(sessionProvider.notifier)
                              .clearSession();
                          if (context.mounted) {
                            context.go('/login');
                          }
                        },
                      ),
                    ),
                  ]),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  String _getInitials(String? name) {
    if (name == null || name.isEmpty) return '?';
    final parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return name[0].toUpperCase();
  }
}

class _ProfileInfoTile extends StatelessWidget {
  const _ProfileInfoTile({
    required this.icon,
    required this.label,
    required this.value,
  });
  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: kPrimary.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, size: 18, color: kPrimary),
      ),
      title: Text(label,
          style: const TextStyle(
              fontSize: 11, color: kTextSecondary)),
      subtitle: Text(value,
          style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w500,
              color: kTextPrimary)),
    );
  }
}

class _ActionTile extends StatelessWidget {
  const _ActionTile({
    required this.icon,
    required this.label,
    required this.onTap,
    this.color,
  });
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = color ?? kTextPrimary;
    return ListTile(
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: c.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, size: 18, color: c),
      ),
      title: Text(
        label,
        style: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          color: c,
        ),
      ),
      trailing: const Icon(Icons.chevron_right,
          size: 18, color: kTextSecondary),
      onTap: onTap,
    );
  }
}
