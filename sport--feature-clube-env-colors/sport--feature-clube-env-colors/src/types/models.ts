export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "coach" | "manager";
};

export type ProfileDetails = {
  id: string;
  userName: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  gender: string | null;
  nationality: string | null;
  phoneNumber: string | null;
  cellPhoneNumber: string | null;
  cellPhoneNumber2: string | null;
  streetAddress: string | null;
  zipCode: string | null;
  city: string | null;
  stateOrRegion: string | null;
  country: string | null;
  companyName: string | null;
  taxValue: string | null;
  taxId: string | null;
  medicalInformation: string | null;
  emergencyContactNumber: string | null;
  avatarFileAssetId: string | null;
  avatarUrl: string | null;
  emailConfirmed: boolean;
  roles: string[];
};

export type CalendarEvent = {
  id: string;
  title: string;
  eventDate: string;
  venue: string;
};

export type ChatChannel = {
  id: string;
  name: string;
  unreadCount: number;
};

export type Contact = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

/** Club contacts list item; `userId` is required to start a direct chat. */
export type ClubContactListItem = {
  id: string;
  userId?: string | null;
  registeredUserId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  userName?: string | null;
  email?: string | null;
  name?: string | null;
  cellPhoneNumber?: string | null;
};

export type ClubMemberListItem = {
  userId: string;
  clubId: string;
  username: string;
  status?: string | null;
  roles?: string[] | null;
};

export type ClubSettings = {
  clubName: string;
  timezone: string;
  notificationsEnabled: boolean;
};

export type ClubSport = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
};

export type ClubSummary = {
  id: string;
  name: string;
  description: string | null;
  inviteCode: string;
  isActive: boolean;
  sports: ClubSport[];
};

export type ClubMemberAssignment = {
  userId: string;
  userName: string;
  email: string;
  assignedAt: string;
};

export type ClubRoleAssignment = {
  userId: string;
  userName: string;
  email: string;
  roleId: string;
  roleName: string;
  roleDisplayName: string;
  assignedAt: string;
};

export type ClubTeamDetails = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  members: ClubMemberAssignment[];
  roles: ClubRoleAssignment[];
};

export type ClubGroupDetails = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  members: ClubMemberAssignment[];
  roles: ClubRoleAssignment[];
  teams: ClubTeamDetails[];
  subGroups: ClubGroupDetails[];
};

export type GroupTreeNode = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  teams: ClubTeamDetails[];
  subGroups: GroupTreeNode[];
};

export type SportGroupTree = GroupTreeNode & {
  sport: {
    id: string;
    name: string;
  };
  club: {
    id: string;
    name: string;
  };
};

export type ClubSportDetails = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  members: ClubMemberAssignment[];
  roles: ClubRoleAssignment[];
  groups: ClubGroupDetails[];
};

export type ClubDetails = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  inviteCode: string;
  sports: ClubSportDetails[];
  // Extended fields returned by the API (may be null/undefined if not set)
  currencyCode?: string | null;
  domainName?: string | null;
  subdomainName?: string | null;
  country?: string | null;
  resourceImageMaxCount?: number | null;
  resourceImageAllowedFormats?: string | null;
  resourceImageMaxSizeMb?: number | null;
  mainColor?: string | null;
  secondColor?: string | null;
};

export type SportSummary = {
  id: string;
  name: string;
  description: string | null;
  type: string | null;
  isActive: boolean;
  club: {
    id: string;
    name: string;
  };
};

export type PostAttachment = {
  id: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  storageUri: string;
  fileAssetId: string | null;
};

export type ClubPost = {
  id: string;
  clubId: string;
  authorUserId: string;
  authorDisplayName: string;
  ownerEntityId: string;
  ownerType: string;
  ownerDisplayName: string;
  title: string;
  content: string;
  scope: string;
  status: string;
  isSticky: boolean;
  commentsEnabled: boolean;
  notifyRecipients: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
  publishedAtUtc: string | null;
  scheduledPublishAtUtc: string | null;
  viewCount: number;
  reactionCount: number;
  commentCount: number;
  targetGroupIds: string[];
  visibilityRoles: string[];
  attachments: PostAttachment[];
};

export type ClubPostReactionFeed = {
  items: Array<Record<string, unknown>>;
  currentUserReaction: Record<string, unknown> | string | null;
};

export type ClubPostComment = Record<string, unknown> & {
  id?: string;
  content?: string;
  authorDisplayName?: string;
  createdAtUtc?: string;
};

export type ClubPostDetails = ClubPost & {
  reactions: ClubPostReactionFeed;
  comments: ClubPostComment[];
};

export type ClubPostsPageData = {
  page: number;
  pageSize: number;
  total: number;
  items: ClubPost[];
};
