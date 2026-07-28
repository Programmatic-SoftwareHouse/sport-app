import { BookOpen, CalendarCheck, CalendarDays, CreditCard, DoorOpen, Film, FileText, Flag, LayoutDashboard, MessageCircle, Newspaper, Settings, Shield, ShieldCheck, Trophy, UserRound, Users, UsersRound, WandSparkles, Warehouse } from "lucide-react";

import type { LucideIcon } from "lucide-react";

export type NavigationCategory = "General" | "Club" | "Competition" | "Scheduling" | "Finance" | "Content" | "Analytics" | "Account" | "Dev";

export type NavigationItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  category: NavigationCategory;
  requiredFeature?: string;
  requiredAnyFeature?: string[];
  /** When true, this item remains visible while in group mode. */
  groupModeSupported?: boolean;
};

export const navigationItems: NavigationItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, category: "General", groupModeSupported: true },

  { label: "Clubs", to: "/clubs", icon: Shield, category: "Club" },
  {
    label: "Club Members",
    to: "/clubs/members",
    icon: UsersRound,
    category: "Club",
    requiredAnyFeature: ["CLUB_MEMBERS_VIEW", "CLUB_MEMBERS_MANAGE"],
    groupModeSupported: true,
  },
  { label: "Club Roles", to: "/clubs/roles", icon: ShieldCheck, category: "Club", requiredFeature: "DOMAIN_ROLES_MANAGE" },
  {
    label: "Club Lobby",
    to: "/clubs/lobby",
    icon: DoorOpen,
    category: "Club",
    requiredAnyFeature: ["CLUB_LOBBY_VIEW", "CLUB_LOBBY_MANAGE"],
  },
  { label: "Contacts", to: "/contacts", icon: Users, category: "Club", requiredFeature: "CLUB_CONTACTS_MANAGE" },
  {
    label: "Club Settings",
    to: "/settings",
    icon: Settings,
    category: "Club",
    requiredAnyFeature: ["CLUB_SETTINGS_VIEW", "CLUB_SETTINGS_MANAGE"],
  },

  {
    label: "Tournaments",
    to: "/tournaments",
    icon: Trophy,
    category: "Competition",
    requiredAnyFeature: ["TOURNAMENTS_VIEW", "TOURNAMENTS_MANAGE"],
    groupModeSupported: true,
  },
  {
    label: "Matches",
    to: "/matches",
    icon: Flag,
    category: "Competition",
    requiredAnyFeature: ["MATCHES_VIEW", "MATCHES_MANAGE"],
  },
  {
    label: "Teams",
    to: "/teams",
    icon: UsersRound,
    category: "Competition",
  },

  {
    label: "Calendar",
    to: "/calendar",
    icon: CalendarDays,
    category: "Scheduling",
    requiredAnyFeature: ["CALENDAR_VIEW", "CALENDAR_MANAGE"],
    groupModeSupported: true,
  },
  {
    label: "Resources",
    to: "/resources",
    icon: Warehouse,
    category: "Scheduling",
    requiredAnyFeature: ["RESOURCES_VIEW", "RESOURCES_MANAGE"],
    groupModeSupported: true,
  },
  {
    label: "Reservations",
    to: "/resources/reservations",
    icon: CalendarCheck,
    category: "Scheduling",
    requiredAnyFeature: ["RESOURCES_VIEW", "RESOURCES_MANAGE"],
    groupModeSupported: true,
  },

  {
    label: "Payments",
    to: "/payments",
    icon: CreditCard,
    category: "Finance",
    requiredAnyFeature: ["PAYMENTS_VIEW", "PAYMENTS_MANAGE"],
  },

  {
    label: "Posts",
    to: "/posts",
    icon: Newspaper,
    category: "Content",
    requiredAnyFeature: ["POSTS_VIEW", "POSTS_CONTRIBUTE", "POSTS_MANAGE"],
    groupModeSupported: true,
  },
  {
    label: "Chats",
    to: "/chats",
    icon: MessageCircle,
    category: "Content",
    requiredAnyFeature: ["CLUB_CHATS_VIEW", "CLUB_CHATS_USE", "CHATS_MANAGE"],
  },
  {
    label: "Training Library",
    to: "/development/training-library",
    icon: BookOpen,
    category: "Content",
    requiredAnyFeature: ["TRAINING_VIEW", "TRAINING_MANAGE"],
  },
  {
    label: "Videos Library",
    to: "/development/videos",
    icon: Film,
    category: "Content",
    requiredAnyFeature: [
      "VIDEO_LIBRARY_VIEW",
      "VIDEO_LIBRARY_MANAGE",
      "VIDEO_COLLECTIONS_VIEW",
      "VIDEO_COLLECTIONS_MANAGE",
      "VEO_VIDEOS_VIEW",
      "VEO_VIDEOS_MANAGE",
    ],
    groupModeSupported: true,
  },

  { label: "Reports", to: "/reports", icon: FileText, category: "Analytics" },
  {
    label: "Groups",
    to: "/groups",
    icon: UsersRound,
    category: "Analytics",
    requiredAnyFeature: ["GROUPS_VIEW", "GROUPS_MANAGE"],
    groupModeSupported: true,
  },

  { label: "Profile", to: "/profile", icon: UserRound, category: "Account", groupModeSupported: true },

  // { label: "UI Kit", to: "/ui-kit", icon: WandSparkles, category: "Dev" },
];

export const navigationCategories: NavigationCategory[] = [
  "General",
  "Club",
  "Competition",
  "Scheduling",
  "Finance",
  "Content",
  "Analytics",
  "Account",
  "Dev",
];
