import 'package:flutter/material.dart';
import 'package:iconsax/iconsax.dart';
import 'package:nadina/app/scaffold_key.dart';

/// A hamburger icon button that opens the shared AppShell drawer.
class MenuButton extends StatelessWidget {
  const MenuButton({super.key});

  @override
  Widget build(BuildContext context) {
    return IconButton(
      icon: const Icon(Iconsax.menu_1),
      tooltip: 'Menu',
      onPressed: () => appScaffoldKey.currentState?.openDrawer(),
    );
  }
}
