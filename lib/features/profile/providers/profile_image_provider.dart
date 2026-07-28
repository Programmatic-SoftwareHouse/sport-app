import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:nadina/core/storage/storage_service.dart';

/// Holds the locally cached profile image.
///
/// For now the picked image is copied into the app's documents directory and
/// its path is persisted via [StorageService]. There is a dedicated upload
/// endpoint that will replace this local-only caching later.
class ProfileImageNotifier extends StateNotifier<File?> {
  ProfileImageNotifier() : super(null) {
    _load();
  }

  final _picker = ImagePicker();

  Future<void> _load() async {
    try {
      final path = await StorageService.instance.getProfileImagePath();
      if (path != null && File(path).existsSync()) {
        state = File(path);
      }
    } catch (_) {
      // Ignore cache read errors; just show no local image.
    }
  }

  Future<void> pickFromGallery() =>
      _pickAndCache(ImageSource.gallery);

  Future<void> pickFromCamera() => _pickAndCache(ImageSource.camera);

  Future<void> _pickAndCache(ImageSource source) async {
    final picked = await _picker.pickImage(
      source: source,
      maxWidth: 1024,
      maxHeight: 1024,
      imageQuality: 85,
    );
    if (picked == null) return;

    final dir = await getApplicationDocumentsDirectory();
    final ext = picked.path.contains('.')
        ? picked.path.split('.').last
        : 'jpg';
    final fileName =
        'profile_${DateTime.now().millisecondsSinceEpoch}.$ext';
    final saved = await File(picked.path).copy('${dir.path}/$fileName');

    // Remove the previously cached image so storage doesn't pile up.
    final old = state;
    await StorageService.instance.saveProfileImagePath(saved.path);
    state = saved;
    if (old != null && old.path != saved.path) {
      try {
        if (old.existsSync()) await old.delete();
      } catch (_) {}
    }
  }

  Future<void> clear() async {
    final old = state;
    await StorageService.instance.clearProfileImagePath();
    state = null;
    if (old != null) {
      try {
        if (old.existsSync()) await old.delete();
      } catch (_) {}
    }
  }
}

final profileImageProvider =
    StateNotifierProvider<ProfileImageNotifier, File?>(
  (ref) => ProfileImageNotifier(),
);
