import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nadina/config/app_config.dart';
import 'package:nadina/core/storage/storage_service.dart';

class SessionState {
  final String? token;
  final String? selectedClubId;
  final String? selectedSportId;
  final String? selectedGroupId;
  final String? userName;
  final String? userDisplayName;
  final String? userAvatarUrl;

  const SessionState({
    this.token,
    this.selectedClubId,
    this.selectedSportId,
    this.selectedGroupId,
    this.userName,
    this.userDisplayName,
    this.userAvatarUrl,
  });

  bool get isAuthenticated => token != null;

  SessionState copyWith({
    String? token,
    String? selectedClubId,
    String? selectedSportId,
    String? selectedGroupId,
    String? userName,
    String? userDisplayName,
    String? userAvatarUrl,
    bool clearToken = false,
    bool clearClubId = false,
    bool clearSportId = false,
    bool clearGroupId = false,
  }) {
    return SessionState(
      token: clearToken ? null : (token ?? this.token),
      selectedClubId: clearClubId ? null : (selectedClubId ?? this.selectedClubId),
      selectedSportId: clearSportId ? null : (selectedSportId ?? this.selectedSportId),
      selectedGroupId: clearGroupId ? null : (selectedGroupId ?? this.selectedGroupId),
      userName: userName ?? this.userName,
      userDisplayName: userDisplayName ?? this.userDisplayName,
      userAvatarUrl: userAvatarUrl ?? this.userAvatarUrl,
    );
  }
}

class SessionNotifier extends StateNotifier<SessionState> {
  SessionNotifier() : super(const SessionState()) {
    _init();
  }

  Future<void> _init() async {
    final storage = StorageService.instance;
    final token = await storage.getToken();
    final clubId = AppConfig.clubId ?? await storage.getClubId();
    final sportId = AppConfig.sportId ?? await storage.getSportId();
    final groupId = await storage.getGroupId();

    state = SessionState(
      token: token,
      selectedClubId: clubId,
      selectedSportId: sportId,
      selectedGroupId: groupId,
    );
  }

  String? get token => state.token;
  String? get selectedClubId => state.selectedClubId;
  String? get selectedSportId => state.selectedSportId;
  String? get selectedGroupId => state.selectedGroupId;

  Future<void> setToken(String token) async {
    await StorageService.instance.saveToken(token);
    state = state.copyWith(token: token);
  }

  Future<void> setClubId(String clubId) async {
    if (AppConfig.clubId != null) return;
    await StorageService.instance.saveClubId(clubId);
    state = state.copyWith(selectedClubId: clubId);
  }

  Future<void> setSportId(String sportId) async {
    if (AppConfig.sportId != null) return;
    await StorageService.instance.saveSportId(sportId);
    state = state.copyWith(selectedSportId: sportId);
  }

  Future<void> setGroupId(String groupId) async {
    await StorageService.instance.saveGroupId(groupId);
    state = state.copyWith(selectedGroupId: groupId);
  }

  void setUserInfo({String? userName, String? displayName, String? avatarUrl}) {
    state = state.copyWith(
      userName: userName,
      userDisplayName: displayName,
      userAvatarUrl: avatarUrl,
    );
  }

  Future<void> clearSession() async {
    await StorageService.instance.clearAll();
    state = const SessionState();
  }
}

final sessionProvider =
    StateNotifierProvider<SessionNotifier, SessionState>((ref) {
  final notifier = SessionNotifier();
  sessionNotifier = notifier;
  return notifier;
});

SessionNotifier? sessionNotifier;
