import 'package:flutter_dotenv/flutter_dotenv.dart';

class AppConfig {
  AppConfig._();

  static String get apiBaseUrl =>
      dotenv.env['API_BASE_URL'] ?? 'http://localhost:3000/api';

  static String? get chatsHubUrl {
    final v = dotenv.env['CHATS_HUB_URL'];
    return (v == null || v.isEmpty) ? null : v;
  }

  static String? get clubId {
    final v = dotenv.env['CLUB_ID'];
    return (v == null || v.isEmpty) ? null : v;
  }

  static String? get sportId {
    final v = dotenv.env['SPORT_ID'];
    return (v == null || v.isEmpty) ? null : v;
  }

  static String get clubName => dotenv.env['CLUB_NAME'] ?? 'Nadina';

  static String? get clubLogoUrl {
    final v = dotenv.env['CLUB_LOGO_URL'];
    return (v == null || v.isEmpty) ? null : v;
  }

  static String get colorPrimary =>
      dotenv.env['COLOR_PRIMARY'] ?? '#00338d';

  static String get colorSecondary =>
      dotenv.env['COLOR_SECONDARY'] ?? '#da1a2e';

  // Firebase
  static String get firebaseApiKey =>
      dotenv.env['FIREBASE_API_KEY'] ?? '';
  static String get firebaseAuthDomain =>
      dotenv.env['FIREBASE_AUTH_DOMAIN'] ?? '';
  static String get firebaseProjectId =>
      dotenv.env['FIREBASE_PROJECT_ID'] ?? '';
  static String get firebaseStorageBucket =>
      dotenv.env['FIREBASE_STORAGE_BUCKET'] ?? '';
  static String get firebaseMessagingSenderId =>
      dotenv.env['FIREBASE_MESSAGING_SENDER_ID'] ?? '';
  static String get firebaseAppId =>
      dotenv.env['FIREBASE_APP_ID'] ?? '';

  static bool get hasFirebaseConfig =>
      firebaseApiKey.isNotEmpty && firebaseProjectId.isNotEmpty;
}
