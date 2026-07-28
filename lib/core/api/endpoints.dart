class Endpoints {
  Endpoints._();

  static const auth = _Auth();
  static const calendar = _Calendar();
  static const chats = _Chats();
  static const contacts = _Contacts();
  static const members = _Members();
  static const groups = _Groups();
  static const clubs = _Clubs();
  static const sports = _Sports();
  static const tournaments = _Tournaments();
  static const matches = _Matches();
  static const teams = _Teams();
  static const profile = _Profile();
  static const resources = _Resources();
  static const reservations = _Reservations();
  static const resourceTypes = _ResourceTypes();
  static const payments = _Payments();
  static const domainRoles = _DomainRoles();
  static const userAssignments = _UserAssignments();
  static const clubLobby = _ClubLobby();
}

class _Auth {
  const _Auth();
  String get login => '/Auth/login';
  String get register => '/Auth/register';
  String get me => '/auth/me';
  String get registerContact => '/Auth/register/contact';
}

class _Calendar {
  const _Calendar();
  String byClub(String clubId) => '/clubs/$clubId/calendar';
  String events(String clubId) => '/clubs/$clubId/calendar/events';
  String myEvents(String clubId) => '/clubs/$clubId/calendar/me/events';
  String eventById(String clubId, String eventId) =>
      '/clubs/$clubId/calendar/events/$eventId';
}

class _Chats {
  const _Chats();
  String listChannels(String clubId) => '/clubs/$clubId/chats';
  String direct(String clubId) => '/clubs/$clubId/chats/direct';
  String group(String clubId) => '/clubs/$clubId/chats/group';
}

class _Contacts {
  const _Contacts();
  String get list => '/contacts';
  String byClub(String clubId) => '/clubs/$clubId/contacts';
}

class _Members {
  const _Members();
  String byClub(String clubId) => '/clubs/$clubId/members';
  String memberByUserId(String clubId, String userId) =>
      '/clubs/$clubId/members/$userId';
  String approveMembers(String clubId, String userId) =>
      '/clubs/$clubId/members/$userId/approve';
  String rejectMember(String clubId, String userId) =>
      '/clubs/$clubId/members/$userId/reject';
}

class _Groups {
  const _Groups();
  String get list => '/groups';
  String byId(String id) => '/groups/$id';
  String treeById(String id) => '/groups/$id/tree';
}

class _Clubs {
  const _Clubs();
  String get settings => '/clubs/settings';
  String get list => '/clubs';
  String get userClubsMe => '/user-clubs/me';
  String byId(String id) => '/clubs/$id';
  String posts(String clubId) => '/clubs/$clubId/posts';
  String postById(String clubId, String postId) =>
      '/clubs/$clubId/posts/$postId';
  String postPublish(String clubId, String postId) =>
      '/clubs/$clubId/posts/$postId/publish';
  String postComments(String clubId, String postId) =>
      '/clubs/$clubId/posts/$postId/comments';
  String get joinByInvite => '/clubs/invites/join';
  String verifyInvite(String code) => '/clubs/invites/verify/$code';
  String regenerateInvite(String clubId) =>
      '/clubs/invites/$clubId/regenerate';
  String inviteByEmail(String clubId) => '/clubs/invites/$clubId/email';
}

class _Sports {
  const _Sports();
  String get list => '/sports';
  String byId(String id) => '/sports/$id';
}

class _Tournaments {
  const _Tournaments();
  String byClub(String clubId) => '/clubs/$clubId/tournaments';
  String byId(String clubId, String tournamentId) =>
      '/clubs/$clubId/tournaments/$tournamentId';
}

class _Matches {
  const _Matches();
  String get list => '/matches';
  String byId(String id) => '/matches/$id';
  String stats(String matchId) => '/matches/$matchId/stats';
  String goals(String matchId) => '/matches/$matchId/stats/goals';
}

class _Teams {
  const _Teams();
  String get list => '/teams';
  String byId(String id) => '/teams/$id';
}

class _Profile {
  const _Profile();
  String get me => '/profile';
  String get update => '/profile';
}

class _Resources {
  const _Resources();
  String list(String clubId) => '/clubs/$clubId/resources';
  String byId(String clubId, String resourceId) =>
      '/clubs/$clubId/resources/$resourceId';
  String reservations(String resourceId) =>
      '/resources/$resourceId/reservations';
}

class _Reservations {
  const _Reservations();
  String byId(String id) => '/reservations/$id';
  String confirm(String id) => '/reservations/$id/confirm';
}

class _ResourceTypes {
  const _ResourceTypes();
  String get list => '/resource-types';
  String byId(String id) => '/resource-types/$id';
}

class _Payments {
  const _Payments();
  String products(String clubId) => '/clubs/$clubId/payments/products';
  String subscriptions(String clubId) =>
      '/clubs/$clubId/payments/subscriptions';
  String transactions(String clubId) =>
      '/clubs/$clubId/payments/transactions';
  String invoices(String clubId) => '/clubs/$clubId/payments/invoices';
}

class _DomainRoles {
  const _DomainRoles();
  String get list => '/domain-roles';
  String byId(String id) => '/domain-roles/$id';
  String get create => '/domain-roles';
  String update(String id) => '/domain-roles/$id';
  String delete(String id) => '/domain-roles/$id';
  String get syncDefaults => '/domain-roles/defaults/sync';
  String featuresByRole(String roleId) =>
      '/domain-role-features/$roleId/features';
}

class _UserAssignments {
  const _UserAssignments();
  String clubRoleByUser(String clubId, String userId, String roleId) =>
      '/user-assignments/club/$clubId/user/$userId/roles/$roleId';
  String sportMember(String clubId, String sportId) =>
      '/user-assignments/clubs/$clubId/sports/$sportId';
  String sportMemberByUser(String clubId, String sportId, String userId) =>
      '/user-assignments/clubs/$clubId/sports/$sportId/users/$userId';
  String sportRoleByUser(
          String clubId, String sportId, String roleId, String userId) =>
      '/user-assignments/clubs/$clubId/sports/$sportId/roles/$roleId/users/$userId';
  String groupMember(String clubId, String groupId) =>
      '/user-assignments/clubs/$clubId/groups/$groupId';
  String groupMemberByUser(String clubId, String groupId, String userId) =>
      '/user-assignments/clubs/$clubId/groups/$groupId/users/$userId';
  String teamMember(String clubId, String teamId) =>
      '/user-assignments/clubs/$clubId/teams/$teamId';
  String teamMemberByUser(String clubId, String teamId, String userId) =>
      '/user-assignments/clubs/$clubId/teams/$teamId/users/$userId';
}

class _ClubLobby {
  const _ClubLobby();
  String byClub(String clubId) => '/clubs/$clubId/lobby';
  String forms(String clubId) => '/clubs/$clubId/lobby/forms';
  String formById(String clubId, String formId) =>
      '/clubs/$clubId/lobby/forms/$formId';
  String submissionsByForm(String clubId, String formId) =>
      '/clubs/$clubId/lobby/forms/$formId/submissions';
}
