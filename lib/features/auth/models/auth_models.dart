class LoginRequest {
  final String userName;
  final String password;

  const LoginRequest({required this.userName, required this.password});

  Map<String, dynamic> toJson() => {
        'userName': userName,
        'password': password,
      };
}

class RegisterRequest {
  final String userName;
  final String email;
  final String password;
  final String? displayName;

  const RegisterRequest({
    required this.userName,
    required this.email,
    required this.password,
    this.displayName,
  });

  Map<String, dynamic> toJson() => {
        'userName': userName,
        'email': email,
        'password': password,
        if (displayName != null) 'displayName': displayName,
      };
}

class AuthResponse {
  final String? token;
  final String? message;
  final bool success;

  const AuthResponse({
    this.token,
    this.message,
    this.success = false,
  });

  factory AuthResponse.fromJson(Map<String, dynamic> json) {
    final data = json['data'];
    return AuthResponse(
      token: data is Map ? data['token']?.toString() : null,
      message: json['message']?.toString(),
      success: json['success'] == true || json['isSuccess'] == true,
    );
  }
}

class UserProfile {
  final String? id;
  final String? userName;
  final String? displayName;
  final String? email;
  final String? avatarUrl;
  final String? phone;

  const UserProfile({
    this.id,
    this.userName,
    this.displayName,
    this.email,
    this.avatarUrl,
    this.phone,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final data = json['data'] ?? json;
    return UserProfile(
      id: data['id']?.toString(),
      userName: data['userName']?.toString(),
      displayName: data['displayName']?.toString() ??
          data['fullName']?.toString(),
      email: data['email']?.toString(),
      avatarUrl: data['avatarUrl']?.toString() ??
          data['profileImageUrl']?.toString(),
      phone: data['phone']?.toString() ?? data['phoneNumber']?.toString(),
    );
  }

  String get displayNameOrUsername =>
      displayName?.isNotEmpty == true ? displayName! : (userName ?? 'User');
}
