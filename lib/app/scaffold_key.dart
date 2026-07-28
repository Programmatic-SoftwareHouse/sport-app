import 'package:flutter/material.dart';

/// Global key shared between AppShell and all child pages so that
/// any page can open the drawer that lives on the shell Scaffold.
final GlobalKey<ScaffoldState> appScaffoldKey = GlobalKey<ScaffoldState>();
