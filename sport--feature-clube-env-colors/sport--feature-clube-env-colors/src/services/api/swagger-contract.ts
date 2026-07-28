import type { ApiResponse, PaginatedResponse } from "@/types/api";
import type {
  ClubDetails,
  ChatChannel,
  ClubSettings,
  ClubPostsPageData,
  ClubPostDetails,
  ClubPost,
  ClubPostComment,
  SportGroupTree,
  ClubSummary,
  ClubContactListItem,
  ClubMemberListItem,
  Contact,
  ProfileDetails,
  SportSummary,
  UserProfile,
} from "@/types/models";

/**
 * Swagger-backed API contract placeholder.
 * Replace this file with generated types from your uploaded OpenAPI spec
 * (or map generated types to these aliases).
 */
export type SwaggerPaths = {
  auth: {
    login: "/Auth/login";
    register: "/Auth/register";
    me: "/auth/me";
  };
  calendar: {
    byClub: "/clubs/{clubId}/calendar";
    events: "/clubs/{clubId}/calendar/events";
    myEvents: "/clubs/{clubId}/calendar/me/events";
    eventById: "/clubs/{clubId}/calendar/events/{eventId}";
    validateBooking: "/clubs/{clubId}/calendar/events/validate-resource-booking";
    templates: "/clubs/{clubId}/calendar/templates";
    templateById: "/clubs/{clubId}/calendar/templates/{templateId}";
    templatePublish: "/clubs/{clubId}/calendar/templates/{templateId}/publish";
  };
  chats: {
    listChannels: "/chats/channels";
  };
  contacts: {
    list: "/contacts";
  };
  groups: {
    list: "/api/groups";
    byId: "/api/groups/{id}";
    treeById: "/api/groups/{id}/tree";
  };
  clubs: {
    settings: "/clubs/settings";
    list: "/clubs";
    byId: "/clubs/{id}";
    posts: "/clubs/{id}/posts";
    postById: "/clubs/{clubId}/posts/{postId}";
    postReport: "/clubs/{clubId}/posts/{postId}/report";
    postComments: "/clubs/{clubId}/posts/{postId}/comments";
    postCommentById: "/clubs/{clubId}/posts/{postId}/comments/{commentId}";
    postCommentReport: "/clubs/{clubId}/posts/{postId}/comments/{commentId}/report";
    postPublish: "/clubs/{clubId}/posts/{postId}/publish";
  };
  sports: {
    list: "/sports";
    byId: "/sports/{id}";
  };
  matches: {
    list: "/api/matches";
    byId: "/api/matches/{id}";
  };
  teams: {
    list: "/api/teams";
  };
  profile: {
    me: "/profile";
    update: "/profile";
  };
};

export type LoginRequest = {
  userName: string;
  password: string;
};

export type RegisterRequest = {
  userName: string;
  email: string;
  password: string;
};

export type RegisterContactRequest = {
  invitationToken: string;
  userName: string;
  password: string;
};

export type LoginResponse = ApiResponse<{
  token: string;
  expiresAt: string;
}>;
export type RegisterResponse = ApiResponse<{
  id: string;
  email: string;
}>;
export type RegisterContactResponse = ApiResponse<{
  id?: string;
  userName?: string;
} | null>;
export type MeResponse = ApiResponse<UserProfile>;

/**
 * Swagger `FeatureRequest` (domain-role-features catalog shape).
 * Effective permission keys for RBAC are typically carried in `key` (e.g. `POSTS_VIEW`).
 */
export type FeatureRequestLike = {
  key?: string | null;
  name?: string | null;
  description?: string | null;
  isActive?: boolean;
};

/**
 * Common envelope for GET `/user-assignments/clubs/{clubId}/assignment-tree/me`
 * (swagger path `/api/user-assignments/clubs/{clubId}/assignment-tree/me` — response body not fully specified).
 */
export type ClubAssignmentTreeMeApiEnvelope = {
  success?: boolean;
  message?: string | null;
  errors?: unknown;
  /** Tree / DTO payload; may include nested roles and `FeatureRequest`-like entries */
  data?: unknown;
};
export type CalendarEventType = "Game" | "Practice" | "Meeting" | "Camp" | "Cup" | "Other";
export type CalendarOwnerType = "Club" | "Sport" | "Group" | "User";
export type DayOfWeek = "Sunday" | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday";

export type CalendarEventRecord = {
  id: string;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  eventType?: CalendarEventType | string | null;
  ownerType?: CalendarOwnerType | string | null;
  ownerId?: string | null;
  isAllDay?: boolean | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  location?: string | null;
  matchId?: string | null;
  resourceId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ClubCalendarRecord = {
  id?: string;
  clubId?: string;
  name?: string | null;
  description?: string | null;
  timezone?: string | null;
};

export type CalendarScheduleTemplateBookingRequest = {
  title?: string | null;
  description?: string | null;
  category?: string | null;
  eventType?: CalendarEventType;
  dayOfWeek?: DayOfWeek;
  startTimeLocal?: string;
  endTimeLocal?: string;
  groupId?: string;
  resourceId?: string | null;
  location?: string | null;
};

export type CalendarScheduleTemplateRecord = {
  id: string;
  sportId?: string | null;
  name?: string | null;
  description?: string | null;
  isActive?: boolean | null;
  bookings?: CalendarScheduleTemplateBookingRequest[] | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ClubCalendarUpdateRequest = {
  name?: string | null;
  description?: string | null;
  timezone?: string | null;
};

export type CalendarEventCreateRequest = {
  title?: string | null;
  description?: string | null;
  category?: string | null;
  eventType?: CalendarEventType;
  ownerType?: CalendarOwnerType;
  ownerId?: string | null;
  isAllDay?: boolean;
  startsAtUtc?: string;
  endsAtUtc?: string;
  location?: string | null;
  matchId?: string | null;
  resourceId?: string | null;
};

export type CalendarEventUpdateRequest = {
  title?: string | null;
  description?: string | null;
  category?: string | null;
  ownerType?: CalendarOwnerType;
  ownerId?: string | null;
  eventType?: CalendarEventType;
  isAllDay?: boolean | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  location?: string | null;
  matchId?: string | null;
  removeMatch?: boolean | null;
  resourceId?: string | null;
  removeResource?: boolean | null;
};

export type ResourceBookingPreviewRequest = {
  resourceId: string;
  startsAtUtc: string;
  endsAtUtc: string;
  currentEventId?: string | null;
};

export type CalendarScheduleTemplateCreateRequest = {
  sportId: string;
  name?: string | null;
  description?: string | null;
  isActive: boolean;
  bookings?: CalendarScheduleTemplateBookingRequest[] | null;
};

export type CalendarScheduleTemplateUpdateRequest = {
  name?: string | null;
  description?: string | null;
  isActive?: boolean | null;
  bookings?: CalendarScheduleTemplateBookingRequest[] | null;
};

export type CalendarScheduleTemplatePublishRequest = {
  startsAtUtc: string;
  endsAtUtc: string;
};

export type CalendarListResponse = ApiResponse<CalendarEventRecord[]>;
export type MyCalendarListResponse = ApiResponse<CalendarEventRecord[]>;
export type CalendarEventDetailsResponse = ApiResponse<CalendarEventRecord | null>;
export type CalendarEventMutationResponse = ApiResponse<CalendarEventRecord | null>;
export type ClubCalendarResponse = ApiResponse<ClubCalendarRecord | null>;
export type ClubCalendarMutationResponse = ApiResponse<ClubCalendarRecord | null>;
export type TemplateListResponse = ApiResponse<CalendarScheduleTemplateRecord[]>;
export type TemplateDetailsResponse = ApiResponse<CalendarScheduleTemplateRecord | null>;
export type TemplateMutationResponse = ApiResponse<CalendarScheduleTemplateRecord | null>;
export type ResourceBookingValidationResponse = ApiResponse<{
  available?: boolean;
  conflicts?: unknown[] | null;
} | null>;
export type JsonPatchOperation = {
  op: string;
  path: string;
  value?: unknown;
  from?: string;
};
export type ChatsListResponse = PaginatedResponse<ChatChannel>;
export type ContactsListResponse = PaginatedResponse<Contact>;
export type ClubContactsListResponse = PaginatedResponse<ClubContactListItem>;
export type ClubMembersListResponse = ApiResponse<ClubMemberListItem[]>;
export type StartDirectChatRequest = {
  contactUserId: string;
};
export type DirectChatResponse = ApiResponse<unknown>;
export type CreateGroupChatRequest = {
  name: string;
  participantUserIds: string[];
};
export type GroupChatResponse = ApiResponse<unknown>;
export type GroupRecord = {
  id: string;
  name?: string | null;
  description?: string | null;
  sportId?: string | null;
  parentGroupId?: string | null;
  isActive?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
  subGroups?: GroupRecord[] | null;
};
export type GroupCreateRequest = {
  name?: string | null;
  description?: string | null;
  sportId: string;
  parentGroupId?: string | null;
};
export type GroupUpdateRequest = {
  name?: string | null;
  description?: string | null;
  isActive?: boolean | null;
  parentGroupId?: string | null;
};
export type GroupsListResponse = ApiResponse<SportGroupTree[]>;
export type GroupListResponse = ApiResponse<GroupRecord[] | null>;
export type GroupDetailsResponse = ApiResponse<GroupRecord | null>;
export type GroupMutationResponse = ApiResponse<GroupRecord | null>;
export type DeleteGroupResponse = ApiResponse<null>;
export type TeamRecord = {
  id: string;
  name: string;
  description?: string | null;
  isActive?: boolean | null;
  group?: {
    id?: string;
    name?: string | null;
  } | null;
  sport?: {
    id?: string;
    name?: string | null;
  } | null;
  club?: {
    id?: string;
    name?: string | null;
  } | null;
};
export type TeamCreateRequest = {
  name?: string | null;
  description?: string | null;
  groupId: string;
};
export type TeamUpdateRequest = {
  name?: string | null;
  description?: string | null;
  isActive?: boolean | null;
};
export type TeamsListResponse = ApiResponse<TeamRecord[] | null>;
export type TeamDetailsResponse = ApiResponse<TeamRecord | null>;
export type TeamMutationResponse = ApiResponse<TeamRecord | null>;
export type DeleteTeamResponse = ApiResponse<null>;
export type ClubSettingsResponse = ApiResponse<ClubSettings>;
export type ClubsListResponse = ApiResponse<ClubSummary[]>;
export type ClubDetailsResponse = ApiResponse<ClubDetails>;
export type ClubPostsResponse = ApiResponse<ClubPostsPageData>;
export type ClubPostDetailsResponse = ApiResponse<ClubPostDetails>;
export type CreatePostRequest = {
  title: string;
  content: string;
  scope: string;
  targetGroupIds: string[];
  visibilityRoles: string[];
  commentsEnabled: boolean;
  notifyRecipients: boolean;
  isSticky: boolean;
  postAsClub: boolean;
  publishMode: string;
  scheduledPublishAtUtc: string | null;
};
export type CreatePostResponse = ApiResponse<ClubPost>;
export type UpdatePostAttachmentRequest = {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageUri: string;
  fileAssetId: string | null;
};
export type UpdatePostRequest = {
  title: string;
  content: string;
  scope: string;
  targetGroupIds: string[];
  visibilityRoles: string[];
  attachments: UpdatePostAttachmentRequest[];
  commentsEnabled: boolean;
  notifyRecipients: boolean;
  isSticky: boolean;
  postAsClub: boolean;
  publishMode: string;
  scheduledPublishAtUtc: string | null;
};
export type UpdatePostResponse = ApiResponse<ClubPost>;
export type DeletePostResponse = ApiResponse<null>;
export type PublishPostResponse = ApiResponse<ClubPost | null>;
export type ReportPostRequest = {
  reason: string;
};
export type ReportPostResponse = ApiResponse<null>;
export type CreatePostCommentRequest = {
  content: string;
};
export type CreatePostCommentResponse = ApiResponse<ClubPostComment | null>;
export type DeletePostCommentResponse = ApiResponse<null>;
export type ReportPostCommentRequest = {
  reason: string;
};
export type ReportPostCommentResponse = ApiResponse<null>;
export type CreateClubRequest = {
  name: string;
  description: string;
  currencyCode: string;
  resourceImageMaxCount: number;
  resourceImageAllowedFormats: string;
  resourceImageMaxSizeMb: number;
  mainColor: string;
  secondColor: string;
  domainName: string;
  subdomainName: string;
  country?: string | null;
};
export type CreateClubResponse = ApiResponse<{
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}>;

export type UpdateClubRequest = {
  name: string;
  description: string;
  isActive: boolean;
  currencyCode: string;
  resourceImageMaxCount: number;
  resourceImageAllowedFormats: string;
  resourceImageMaxSizeMb: number;
  mainColor: string;
  secondColor: string;
  domainName: string;
  subdomainName: string;
  country?: string | null;
};

export type UpdateClubResponse = ApiResponse<{
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}>;

export type CreateSportRequest = {
  name: string;
  description: string;
  type: string;
  clubId: string;
};

export type CreateSportResponse = ApiResponse<{
  id: string;
  name: string;
  description: string;
  type: string;
  isActive: boolean;
  clubId: string;
  createdAt: string;
  createdByUserId: string;
  updatedAt: string;
  updatedByUserId: string;
}>;

export type UpdateSportRequest = {
  name: string;
  description: string;
  type: string;
  isActive: boolean;
};

export type UpdateSportResponse = ApiResponse<{
  id: string;
  name: string;
  description: string;
  type: string;
  isActive: boolean;
  clubId: string;
  createdAt: string;
  createdByUserId: string;
  updatedAt: string;
  updatedByUserId: string;
}>;

export type DeleteSportResponse = ApiResponse<null>;

export type SportsListResponse = ApiResponse<SportSummary[]>;
export type TournamentFormat = "League" | "SingleElimination" | "DoubleElimination" | "GroupPlusKnockout";
export type TournamentStatus = "Draft" | "Active" | "Completed" | "Cancelled";
export type TournamentTiebreakerType =
  | "Points"
  | "GoalDifference"
  | "GoalsFor"
  | "HeadToHeadPoints"
  | "HeadToHeadGoalDifference"
  | "FairPlay"
  | "RandomDraw";

export type TournamentRuleRequest = {
  pointsWin?: number;
  pointsDraw?: number;
  pointsLoss?: number;
  allowDraws?: boolean;
  allowReplay?: boolean;
  useExtraTime?: boolean;
  usePenalties?: boolean;
  twoLeggedTies?: boolean;
  awayGoalsRule?: boolean;
  yellowCardLimit?: number;
  redCardSuspensionMatches?: number;
  tiebreakers?: TournamentTiebreakerType[] | null;
};

export type TournamentCreateRequest = {
  name?: string | null;
  season?: string | null;
  format?: TournamentFormat;
  rules?: TournamentRuleRequest;
};

export type TournamentUpdateRequest = {
  name?: string | null;
  season?: string | null;
  status?: TournamentStatus;
  rules?: TournamentRuleRequest;
};

export type TournamentPatchRequest = TournamentUpdateRequest;

export type TournamentSummary = {
  id: string;
  clubId?: string;
  name?: string | null;
  season?: string | null;
  format?: TournamentFormat | string | null;
  status?: TournamentStatus | string | null;
  rules?: TournamentRuleRequest | null;
  createdAt?: string;
  updatedAt?: string;
};

export type TournamentsListResponse = ApiResponse<TournamentSummary[]>;
export type TournamentDetailsResponse = ApiResponse<TournamentSummary | null>;
export type CreateTournamentResponse = ApiResponse<TournamentSummary | null>;
export type UpdateTournamentResponse = ApiResponse<TournamentSummary | null>;
export type PatchTournamentResponse = ApiResponse<TournamentSummary | null>;
export type DeleteTournamentResponse = ApiResponse<null>;

export type MatchPlayerRequest = {
  userId?: string | null;
  displayName?: string | null;
  email?: string | null;
};

export type MatchTeamRequest = {
  teamId?: string | null;
  name?: string | null;
  players?: MatchPlayerRequest[] | null;
};

export type MatchCreateRequest = {
  clubId: string;
  homeTeam: MatchTeamRequest;
  awayTeam: MatchTeamRequest;
  isExternalOpponent: boolean;
  externalOpponentName?: string | null;
  scheduledAtUtc: string;
  endsAtUtc?: string | null;
  location?: string | null;
  notes?: string | null;
  homeFormationId?: string | null;
  awayFormationId?: string | null;
  homeSquadId?: string | null;
  awaySquadId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
};

export type MatchUpdateRequest = {
  homeTeam?: MatchTeamRequest;
  awayTeam?: MatchTeamRequest;
  isExternalOpponent?: boolean | null;
  externalOpponentName?: string | null;
  scheduledAtUtc?: string | null;
  endsAtUtc?: string | null;
  location?: string | null;
  notes?: string | null;
  homeFormationId?: string | null;
  awayFormationId?: string | null;
  homeSquadId?: string | null;
  awaySquadId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
};

export type MatchRecord = {
  id: string;
  clubId?: string | null;
  homeTeam?: MatchTeamRequest | null;
  awayTeam?: MatchTeamRequest | null;
  isExternalOpponent?: boolean | null;
  externalOpponentName?: string | null;
  scheduledAtUtc?: string | null;
  endsAtUtc?: string | null;
  location?: string | null;
  notes?: string | null;
  homeFormationId?: string | null;
  awayFormationId?: string | null;
  homeSquadId?: string | null;
  awaySquadId?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type MatchListResponse = ApiResponse<MatchRecord[] | { items?: MatchRecord[] | null } | null>;
export type MatchDetailsResponse = ApiResponse<MatchRecord | null>;
export type MatchMutationResponse = ApiResponse<MatchRecord | null>;
export type DeleteMatchResponse = ApiResponse<null>;

export type ProfileResponse = ApiResponse<ProfileDetails>;

export type UpdateProfileRequest = {
  userName: string;
  email: string;
  phoneNumber: string | null;
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  gender: string | null;
  nationality: string | null;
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
};

export type UpdateProfileResponse = ApiResponse<ProfileDetails | null>;

export type ResourceTypeRecord = {
  id: string;
  parentId?: string | null;
  name?: string | null;
  slug?: string | null;
  isActive?: boolean | null;
  sortOrder?: number | null;
  isGlobal?: boolean | null;
  children?: ResourceTypeRecord[] | null;
};

export type ClubResourceRecord = {
  id: string;
  clubId?: string | null;
  resourceTypeId?: string | null;
  resourceType?: ResourceTypeRecord | null;
  name?: string | null;
  description?: string | null;
  location?: string | null;
  capacity?: number | null;
  colorHex?: string | null;
  isActive?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ClubResourceCreateRequest = {
  resourceTypeId: string;
  name?: string | null;
  description?: string | null;
  location?: string | null;
  capacity?: number | null;
  colorHex?: string | null;
  isActive: boolean;
};

export type ClubResourceUpdateRequest = {
  resourceTypeId?: string | null;
  name?: string | null;
  description?: string | null;
  location?: string | null;
  capacity?: number | null;
  colorHex?: string | null;
  isActive?: boolean | null;
};

export type ReservationStatus = "Pending" | "Confirmed" | "Cancelled";
export type ReservationPatchAction = "Cancel" | "ChangeTime";

export type ReservationRecord = {
  id: string;
  resourceId?: string | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  attendeeCount?: number | null;
  status?: ReservationStatus | string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ReservationCreateRequest = {
  startsAtUtc: string;
  endsAtUtc: string;
  attendeeCount?: number | null;
};

export type ReservationPatchRequest = {
  action: ReservationPatchAction;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
};

export type ReservationConfirmRequest = {
  acceptFees: boolean;
};

export type ResourceTypeRequest = {
  name?: string | null;
  slug?: string | null;
  parentId?: string | null;
  isActive?: boolean | null;
  sortOrder?: number | null;
};

export type ResourceTypeMutationResponse = ApiResponse<ResourceTypeRecord | null>;
export type DeleteResourceTypeResponse = ApiResponse<null>;
export type ResourceTypesListResponse = ApiResponse<ResourceTypeRecord[] | null>;
export type ClubResourcesListResponse = ApiResponse<ClubResourceRecord[] | null>;
export type ClubResourceDetailsResponse = ApiResponse<ClubResourceRecord | null>;
export type ClubResourceMutationResponse = ApiResponse<ClubResourceRecord | null>;
export type DeleteClubResourceResponse = ApiResponse<null>;
export type ReservationsListResponse = ApiResponse<ReservationRecord[] | null>;
export type ReservationDetailsResponse = ApiResponse<ReservationRecord | null>;
export type ReservationMutationResponse = ApiResponse<ReservationRecord | null>;
export type DeleteReservationResponse = ApiResponse<null>;

// ─── Payments / Stripe ───────────────────────────────────────────────────────

export type StripeAccountLinkRequest = {
  country?: string | null;
  email?: string | null;
  returnUrl?: string | null;
  refreshUrl?: string | null;
};

export type StripePriceRequest = {
  currency?: string | null;
  unitAmount: number;
  interval?: string | null;
  intervalCount?: number | null;
  active: boolean;
};

export type StripeProductRequest = {
  name?: string | null;
  description?: string | null;
  category?: string | null;
  active: boolean;
  prices?: StripePriceRequest[] | null;
};

export type StripeInvoiceLineItemRequest = {
  priceId?: string | null;
  description?: string | null;
  unitAmount: number;
  quantity: number;
  currency?: string | null;
};

export type StripeCheckoutSessionRequest = {
  userId: string;
  priceId: string;
  successUrl?: string | null;
  cancelUrl?: string | null;
};

export type StripeCheckoutInvoiceRequest = {
  userId: string;
  lineItems?: StripeInvoiceLineItemRequest[] | null;
  successUrl?: string | null;
  cancelUrl?: string | null;
};

export type StripeInvoiceRequest = {
  userId: string;
  lineItems?: StripeInvoiceLineItemRequest[] | null;
  dueDateUtc?: string | null;
};

export type StripePriceRecord = {
  id?: string | null;
  currency?: string | null;
  unitAmount?: number | null;
  interval?: string | null;
  intervalCount?: number | null;
  active?: boolean | null;
};

export type StripeProductRecord = {
  id?: string | null;
  name?: string | null;
  description?: string | null;
  category?: string | null;
  active?: boolean | null;
  prices?: StripePriceRecord[] | null;
};

export type StripeInvoiceRecord = {
  id?: string | null;
  userId?: string | null;
  status?: string | null;
  amountDue?: number | null;
  amountPaid?: number | null;
  currency?: string | null;
  dueDate?: string | null;
  paidAt?: string | null;
  createdAt?: string | null;
  productId?: string | null;
  productName?: string | null;
  hostedInvoiceUrl?: string | null;
};

export type StripeSubscriptionRecord = {
  id?: string | null;
  userId?: string | null;
  status?: string | null;
  productId?: string | null;
  productName?: string | null;
  priceId?: string | null;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean | null;
  createdAt?: string | null;
};

export type StripeTransactionRecord = {
  id?: string | null;
  userId?: string | null;
  type?: string | null;
  status?: string | null;
  amount?: number | null;
  currency?: string | null;
  description?: string | null;
  createdAt?: string | null;
};

export type StripeRefundRecord = {
  id?: string | null;
  amount?: number | null;
  currency?: string | null;
  status?: string | null;
  reason?: string | null;
  createdAt?: string | null;
};

export type StripeCreditNoteRecord = {
  id?: string | null;
  amount?: number | null;
  currency?: string | null;
  status?: string | null;
  createdAt?: string | null;
};

export type StripeStatusRecord = {
  isConnected?: boolean | null;
  accountId?: string | null;
  chargesEnabled?: boolean | null;
  payoutsEnabled?: boolean | null;
  detailsSubmitted?: boolean | null;
};

export type StripeRevenueReport = {
  totalRevenue?: number | null;
  currency?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  breakdown?: Array<{ date?: string | null; amount?: number | null }> | null;
};

export type StripeBalanceReport = {
  available?: Array<{ amount?: number | null; currency?: string | null }> | null;
  pending?: Array<{ amount?: number | null; currency?: string | null }> | null;
};

export type StripeOverviewReport = {
  totalRevenue?: number | null;
  totalInvoices?: number | null;
  paidInvoices?: number | null;
  unpaidInvoices?: number | null;
  activeSubscriptions?: number | null;
  currency?: string | null;
};

export type PaymentsProductsListResponse = ApiResponse<StripeProductRecord[] | null>;
export type PaymentsProductMutationResponse = ApiResponse<StripeProductRecord | null>;
export type PaymentsInvoicesListResponse = ApiResponse<StripeInvoiceRecord[] | null>;
export type PaymentsInvoiceDetailsResponse = ApiResponse<StripeInvoiceRecord | null>;
export type PaymentsInvoiceMutationResponse = ApiResponse<StripeInvoiceRecord | null>;
export type PaymentsSubscriptionsListResponse = ApiResponse<StripeSubscriptionRecord[] | null>;
export type PaymentsTransactionsListResponse = ApiResponse<StripeTransactionRecord[] | null>;
export type PaymentsRefundsListResponse = ApiResponse<StripeRefundRecord[] | null>;
export type PaymentsCreditNotesListResponse = ApiResponse<StripeCreditNoteRecord[] | null>;
export type PaymentsStripeStatusResponse = ApiResponse<StripeStatusRecord | null>;
export type PaymentsStripeConnectResponse = ApiResponse<{ url?: string | null } | null>;
export type PaymentsCheckoutResponse = ApiResponse<{ url?: string | null } | null>;
export type PaymentsRevenueReportResponse = ApiResponse<StripeRevenueReport | null>;
export type PaymentsBalanceReportResponse = ApiResponse<StripeBalanceReport | null>;
export type PaymentsOverviewReportResponse = ApiResponse<StripeOverviewReport | null>;

export type RegistrationQuestionType =
  | "ShortAnswer"
  | "LongAnswer"
  | "Number"
  | "Email"
  | "PhoneNumber"
  | "SingleChoice"
  | "MultipleChoice"
  | "Date"
  | "Country";

export type RegistrationUserFieldKey =
  | "FirstName"
  | "LastName"
  | "Email"
  | "DateOfBirth"
  | "PrimaryPhone"
  | "SecondaryPhone"
  | "Gender"
  | "Nationality"
  | "Country"
  | "City"
  | "StateOrRegion"
  | "StreetAddress"
  | "ZipCode"
  | "CompanyName"
  | "EmergencyContactNumber";

export type ClubRegistrationQuestionOptionRequest = {
  value?: string | null;
  label?: string | null;
  displayOrder?: number | null;
};

export type ClubRegistrationQuestionOptionRecord = ClubRegistrationQuestionOptionRequest & {
  id?: string;
};

export type ClubRegistrationQuestionUpsertRequest = {
  title?: string | null;
  description?: string | null;
  questionType?: RegistrationQuestionType | null;
  isRequired?: boolean | null;
  displayOrder?: number | null;
  options?: ClubRegistrationQuestionOptionRequest[] | null;
};

export type ClubRegistrationQuestionRecord = Omit<ClubRegistrationQuestionUpsertRequest, "options"> & {
  id?: string;
  options?: ClubRegistrationQuestionOptionRecord[] | null;
};

export type ClubRegistrationFormSectionUpsertRequest = {
  title?: string | null;
  description?: string | null;
  displayOrder?: number | null;
  userFields?: RegistrationUserFieldKey[] | null;
  questions?: ClubRegistrationQuestionUpsertRequest[] | null;
};

export type ClubRegistrationFormSectionRecord = Omit<ClubRegistrationFormSectionUpsertRequest, "questions"> & {
  id?: string;
  questions?: ClubRegistrationQuestionRecord[] | null;
};

export type ClubRegistrationFormUpsertRequest = {
  title?: string | null;
  category?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  isPublished?: boolean;
  displayOrder?: number | null;
  sections?: ClubRegistrationFormSectionUpsertRequest[] | null;
};

export type ClubLobbyRecord = {
  id?: string;
  clubId?: string;
  title?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  isEnabled?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ClubRegistrationFormRecord = {
  id: string;
  clubId?: string | null;
  title?: string | null;
  category?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  isPublished?: boolean | null;
  displayOrder?: number | null;
  sections?: ClubRegistrationFormSectionRecord[] | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ClubRegistrationQuestionAnswerRequest = {
  questionId: string;
  value?: string | null;
  values?: string[] | null;
};

export type SubmitClubRegistrationFormRequest = {
  userFieldOverrides?: Partial<Record<RegistrationUserFieldKey, string>> | null;
  questionAnswers?: ClubRegistrationQuestionAnswerRequest[] | null;
  notes?: string | null;
};

export type ClubLobbyResponse = ApiResponse<ClubLobbyRecord | null>;
export type ClubLobbyFormsResponse = ApiResponse<ClubRegistrationFormRecord[] | null>;
export type ClubLobbyFormResponse = ApiResponse<ClubRegistrationFormRecord | null>;
export type ClubLobbyFormMutationResponse = ApiResponse<ClubRegistrationFormRecord | null>;
export type ClubLobbyDeleteFormResponse = ApiResponse<unknown>;
export type ClubLobbySubmitFormResponse = ApiResponse<unknown>;
export type ClubLobbyMySubmissionResponse = ApiResponse<unknown>;
export type ClubLobbySubmissionsResponse = ApiResponse<unknown[] | null>;

export type MatchSide = "Home" | "Away";
export type MatchPeriod = "FirstHalf" | "SecondHalf";
export type GoalType = "FreePlay" | "CounterAttack" | "KickOff" | "FreeKick" | "ThrowIn" | "Penalty";

export type MatchStatBase = {
  id: string;
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerId?: string | null;
  playerName?: string | null;
  comment?: string | null;
};

export type MatchGoalRecord = MatchStatBase & {
  assistPlayerId?: string | null;
  assistPlayerName?: string | null;
  assistComment?: string | null;
  goalType?: GoalType | null;
};

export type MatchGoalRequest = {
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerId?: string | null;
  playerName?: string | null;
  comment?: string | null;
  assistPlayerId?: string | null;
  assistPlayerName?: string | null;
  assistComment?: string | null;
  goalType?: GoalType | null;
};

export type MatchShotRecord = MatchStatBase;
export type MatchShotRequest = {
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerId?: string | null;
  playerName?: string | null;
  comment?: string | null;
};

export type MatchPassRecord = MatchStatBase;
export type MatchPassRequest = MatchShotRequest;

export type MatchSaveRecord = MatchStatBase;
export type MatchSaveRequest = MatchShotRequest;

export type MatchCardRecord = MatchStatBase & { reason?: string | null };
export type MatchCardRequest = {
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerId?: string | null;
  playerName?: string | null;
  comment?: string | null;
  reason?: string | null;
};

export type MatchDuelRecord = MatchStatBase & {
  opponentPlayerId?: string | null;
  opponentPlayerName?: string | null;
};
export type MatchDuelRequest = {
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerId?: string | null;
  playerName?: string | null;
  comment?: string | null;
  opponentPlayerId?: string | null;
  opponentPlayerName?: string | null;
};

export type MatchCornerRecord = MatchStatBase;
export type MatchCornerRequest = MatchShotRequest;

export type MatchOffsideRecord = MatchStatBase & {
  causedByPlayerId?: string | null;
  causedByPlayerName?: string | null;
};
export type MatchOffsideRequest = {
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerId?: string | null;
  playerName?: string | null;
  comment?: string | null;
  causedByPlayerId?: string | null;
  causedByPlayerName?: string | null;
};

export type MatchPenaltyRecord = MatchStatBase & { reason?: string | null };
export type MatchPenaltyRequest = MatchCardRequest;

export type MatchSubstitutionRecord = {
  id: string;
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerOutId?: string | null;
  playerOutName?: string | null;
  playerOutComment?: string | null;
  playerInId?: string | null;
  playerInName?: string | null;
  playerInComment?: string | null;
};
export type MatchSubstitutionRequest = {
  side?: MatchSide | null;
  period?: MatchPeriod | null;
  minute?: number | null;
  playerOutId?: string | null;
  playerOutName?: string | null;
  playerOutComment?: string | null;
  playerInId?: string | null;
  playerInName?: string | null;
  playerInComment?: string | null;
};

export type MatchFreeKickRecord = MatchStatBase & { reason?: string | null };
export type MatchFreeKickRequest = MatchCardRequest;

export type MatchStatsData = {
  goals?: MatchGoalRecord[];
  shots?: MatchShotRecord[];
  shotsOnGoal?: MatchShotRecord[];
  passes?: MatchPassRecord[];
  saves?: MatchSaveRecord[];
  yellowCards?: MatchCardRecord[];
  redCards?: MatchCardRecord[];
  duels?: MatchDuelRecord[];
  corners?: MatchCornerRecord[];
  offsides?: MatchOffsideRecord[];
  penalties?: MatchPenaltyRecord[];
  substitutions?: MatchSubstitutionRecord[];
  freeKicks?: MatchFreeKickRecord[];
};

export type MatchStatsResponse = ApiResponse<MatchStatsData | null>;
export type MatchStatMutationResponse = ApiResponse<MatchStatBase | null>;
export type MatchStatDeleteResponse = ApiResponse<unknown>;
