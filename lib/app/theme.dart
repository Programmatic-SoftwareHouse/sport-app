import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

const kPrimary = Color(0xFF00338D);
const kSecondary = Color(0xFFDA1A2E);
const kSurface = Color(0xFFF8FAFF);
const kCard = Color(0xFFFFFFFF);
const kBackground = Color(0xFFF0F4FB);
const kTextPrimary = Color(0xFF1E2F52);
const kTextSecondary = Color(0xFF63728F);
const kBorder = Color(0xFFDCE3F2);

const kNavyDark = Color(0xFF060F1E);
const kNavyMid = Color(0xFF0B1F3A);
const kNavyLight = Color(0xFF0D2F5C);

ThemeData buildTheme() {
  final base = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: kPrimary,
      primary: kPrimary,
      secondary: kSecondary,
      surface: kCard,
      surfaceContainerHighest: kSurface,
    ),
    scaffoldBackgroundColor: kBackground,
    appBarTheme: AppBarTheme(
      backgroundColor: kCard,
      foregroundColor: kTextPrimary,
      elevation: 0,
      shadowColor: Colors.transparent,
      surfaceTintColor: Colors.transparent,
      titleTextStyle: GoogleFonts.inter(
        color: kTextPrimary,
        fontSize: 18,
        fontWeight: FontWeight.w700,
      ),
      iconTheme: const IconThemeData(color: kTextPrimary),
    ),
    cardTheme: CardThemeData(
      color: kCard,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: kBorder, width: 1),
      ),
      margin: EdgeInsets.zero,
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: kPrimary,
        foregroundColor: Colors.white,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        textStyle: GoogleFonts.inter(
          fontSize: 15,
          fontWeight: FontWeight.w600,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: kPrimary,
        side: const BorderSide(color: kBorder, width: 1.5),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        textStyle: GoogleFonts.inter(
          fontSize: 14,
          fontWeight: FontWeight.w500,
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: kSurface,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: kBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: kBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: kPrimary, width: 2),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: kSecondary),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      hintStyle: GoogleFonts.inter(
        color: kTextSecondary,
        fontSize: 14,
      ),
      labelStyle: GoogleFonts.inter(
        color: kTextSecondary,
        fontSize: 14,
      ),
    ),
    bottomNavigationBarTheme: const BottomNavigationBarThemeData(
      backgroundColor: kCard,
      selectedItemColor: kPrimary,
      unselectedItemColor: kTextSecondary,
      elevation: 8,
      type: BottomNavigationBarType.fixed,
    ),
    dividerTheme: const DividerThemeData(
      color: kBorder,
      thickness: 1,
      space: 1,
    ),
    chipTheme: ChipThemeData(
      backgroundColor: kSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
        side: const BorderSide(color: kBorder),
      ),
      labelStyle: GoogleFonts.inter(fontSize: 12),
    ),
    listTileTheme: const ListTileThemeData(
      tileColor: Colors.transparent,
      selectedTileColor: Color(0xFFEFF4FF),
      iconColor: kTextSecondary,
    ),
    navigationDrawerTheme: const NavigationDrawerThemeData(
      backgroundColor: kCard,
      elevation: 1,
    ),
    textTheme: GoogleFonts.interTextTheme().copyWith(
      displayLarge: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w800),
      displayMedium: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w700),
      displaySmall: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w700),
      headlineLarge: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w700),
      headlineMedium: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w600),
      headlineSmall: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w600),
      titleLarge: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w600),
      titleMedium: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w500),
      titleSmall: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w500),
      bodyLarge: GoogleFonts.inter(color: kTextPrimary),
      bodyMedium: GoogleFonts.inter(color: kTextSecondary),
      bodySmall: GoogleFonts.inter(color: kTextSecondary, fontSize: 12),
      labelLarge: GoogleFonts.inter(
          color: kTextPrimary, fontWeight: FontWeight.w600),
    ),
  );
  return base;
}
