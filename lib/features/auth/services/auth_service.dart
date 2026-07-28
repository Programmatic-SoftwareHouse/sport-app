import 'package:dio/dio.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/features/auth/models/auth_models.dart';

class AuthService {
  AuthService._();
  static final instance = AuthService._();

  Future<AuthResponse> login(LoginRequest request) async {
    try {
      final res = await apiClient.post(
        Endpoints.auth.login,
        data: request.toJson(),
      );
      return AuthResponse.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw getErrorMessage(e, 'Login failed. Please try again.');
    }
  }

  Future<AuthResponse> register(RegisterRequest request) async {
    try {
      final res = await apiClient.post(
        Endpoints.auth.register,
        data: request.toJson(),
      );
      return AuthResponse.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw getErrorMessage(e, 'Registration failed. Please try again.');
    }
  }

  Future<UserProfile> getMe() async {
    try {
      final res = await apiClient.get(Endpoints.auth.me);
      return UserProfile.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      throw getErrorMessage(e, 'Failed to load profile.');
    }
  }
}
