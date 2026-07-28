import 'package:dio/dio.dart';
import 'package:nadina/config/app_config.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/core/storage/storage_service.dart';

Dio createApiClient() {
  final dio = Dio(BaseOptions(
    baseUrl: AppConfig.apiBaseUrl,
    connectTimeout: const Duration(seconds: 15),
    receiveTimeout: const Duration(seconds: 15),
    headers: {'Content-Type': 'application/json'},
  ));

  dio.interceptors.add(InterceptorsWrapper(
    onRequest: (options, handler) async {
      final token = sessionNotifier?.token ??
          await StorageService.instance.getToken();
      final clubId = sessionNotifier?.selectedClubId ??
          await StorageService.instance.getClubId();
      final sportId = sessionNotifier?.selectedSportId ??
          await StorageService.instance.getSportId();
      final groupId = sessionNotifier?.selectedGroupId ??
          await StorageService.instance.getGroupId();

      if (token != null) {
        options.headers['Authorization'] = 'Bearer $token';
      }
      if (clubId != null) options.headers['X-Club-Id'] = clubId;
      if (sportId != null) options.headers['X-Sport-Id'] = sportId;
      if (groupId != null) options.headers['X-Group-Id'] = groupId;

      return handler.next(options);
    },
    onError: (error, handler) async {
      if (error.response?.statusCode == 401) {
        sessionNotifier?.clearSession();
        await StorageService.instance.clearToken();
      }
      return handler.next(error);
    },
  ));

  return dio;
}

final apiClient = createApiClient();

String getErrorMessage(DioException e, [String fallback = 'Something went wrong']) {
  final data = e.response?.data;
  if (data is Map) {
    return data['message']?.toString() ??
        data['title']?.toString() ??
        fallback;
  }
  return e.message ?? fallback;
}
