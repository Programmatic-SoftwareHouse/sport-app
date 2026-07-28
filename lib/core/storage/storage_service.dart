import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _tokenKey = 'sports_token';
const _clubIdKey = 'sports_club_id';
const _sportIdKey = 'sports_sport_id';
const _groupIdKey = 'sports_group_id';
const _profileImagePathKey = 'sports_profile_image_path';

class StorageService {
  StorageService._();
  static final StorageService instance = StorageService._();

  final _secure = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  Future<void> saveToken(String token) =>
      _secure.write(key: _tokenKey, value: token);

  Future<String?> getToken() => _secure.read(key: _tokenKey);

  Future<void> clearToken() => _secure.delete(key: _tokenKey);

  Future<void> saveClubId(String clubId) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_clubIdKey, clubId);
  }

  Future<String?> getClubId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_clubIdKey);
  }

  Future<void> clearClubId() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_clubIdKey);
  }

  Future<void> saveSportId(String sportId) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_sportIdKey, sportId);
  }

  Future<String?> getSportId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_sportIdKey);
  }

  Future<void> clearSportId() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_sportIdKey);
  }

  Future<void> saveGroupId(String groupId) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_groupIdKey, groupId);
  }

  Future<String?> getGroupId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_groupIdKey);
  }

  Future<void> clearGroupId() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_groupIdKey);
  }

  Future<void> saveProfileImagePath(String path) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_profileImagePathKey, path);
  }

  Future<String?> getProfileImagePath() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_profileImagePathKey);
  }

  Future<void> clearProfileImagePath() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_profileImagePathKey);
  }

  Future<void> clearAll() async {
    await _secure.deleteAll();
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }
}
