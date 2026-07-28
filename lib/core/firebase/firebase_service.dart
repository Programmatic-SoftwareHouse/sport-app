import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_storage/firebase_storage.dart';
import 'package:flutter/foundation.dart';
import 'package:nadina/config/app_config.dart';

class FirebaseService {
  FirebaseService._();

  static bool _initialized = false;

  static Future<void> initialize() async {
    if (_initialized) return;
    if (!AppConfig.hasFirebaseConfig) {
      debugPrint('FirebaseService: no Firebase config in .env – skipping init');
      return;
    }
    await Firebase.initializeApp(
      options: FirebaseOptions(
        apiKey: AppConfig.firebaseApiKey,
        authDomain: AppConfig.firebaseAuthDomain,
        projectId: AppConfig.firebaseProjectId,
        storageBucket: AppConfig.firebaseStorageBucket,
        messagingSenderId: AppConfig.firebaseMessagingSenderId,
        appId: AppConfig.firebaseAppId,
      ),
    );
    _initialized = true;
    debugPrint('FirebaseService: initialized (project=${AppConfig.firebaseProjectId})');
  }

  static bool get isInitialized => _initialized;

  static FirebaseFirestore get firestore {
    assert(_initialized, 'Call FirebaseService.initialize() first');
    return FirebaseFirestore.instance;
  }

  static FirebaseStorage get storage {
    assert(_initialized, 'Call FirebaseService.initialize() first');
    return FirebaseStorage.instance;
  }
}
