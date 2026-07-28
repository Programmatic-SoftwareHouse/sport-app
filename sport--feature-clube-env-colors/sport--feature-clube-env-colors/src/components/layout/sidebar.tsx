import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { ChevronDown, ChevronRight, UserPlus, X } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuthorization } from "@/features/authorization/use-authorization";
import { navigationItems, navigationCategories, type NavigationItem, type NavigationCategory } from "@/routes/navigation";
import { AppBrandLogo } from "@/components/layout/app-brand-logo";
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher";
import { useSessionStore } from "@/app/store";
import { env } from "@/lib/env";
import { cn } from "@/lib/cn";
import { clubsService } from "@/services/clubs.service";

type SidebarProps = {
  onClose?: () => void;
};

const SECTION_LABEL: Partial<Record<NavigationCategory, string>> = {
  Club: "Management",
  Finance: "",
  Account: "",
  Dev: "",
};

type ExpandableGroupProps = {
  category: NavigationCategory;
  items: NavigationItem[];
  icon: NavigationItem["icon"];
  onClose?: () => void;
};

const ExpandableGroup = ({ category, items, icon: GroupIcon, onClose }: ExpandableGroupProps) => {
  const location = useLocation();
  const isAnyActive = items.some((item) =>
    item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to),
  );
  const [open, setOpen] = useState(isAnyActive);

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-[9px] text-[13px] transition-colors duration-100",
          open || isAnyActive
            ? "bg-[#122240] text-white"
            : "text-white hover:bg-[#0d1a30]",
        )}
      >
        <GroupIcon size={17} strokeWidth={1.6} className="text-white" />
        <span className="flex-1 text-left font-medium">{category}</span>
        {open ? (
          <ChevronDown size={14} className="text-white/40" />
        ) : (
          <ChevronRight size={14} className="text-white/40" />
        )}
      </button>

      {open && (
        <div className="ml-[18px] mt-0.5 border-l border-[#1a2d4a] pl-3">
          {items.map((item) => {
            const isActive = item.to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={onClose}
                className={cn(
                  "block rounded-md px-3 py-[7px] text-[13px] transition-colors duration-75",
                  isActive
                    ? "bg-[#122240] font-medium text-white"
                    : "text-white/70 hover:bg-[#0d1a30] hover:text-white",
                )}
              >
                {item.label}
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
};

const CATEGORY_FIRST_ICON: Record<NavigationCategory, NavigationItem["icon"] | null> = {
  General: null,
  Club: navigationItems.find((i) => i.category === "Club")?.icon ?? null,
  Competition: navigationItems.find((i) => i.category === "Competition")?.icon ?? null,
  Scheduling: navigationItems.find((i) => i.category === "Scheduling")?.icon ?? null,
  Finance: null,
  Content: navigationItems.find((i) => i.category === "Content")?.icon ?? null,
  Analytics: navigationItems.find((i) => i.category === "Analytics")?.icon ?? null,
  Account: null,
  Dev: null,
};

export const Sidebar = ({ onClose }: SidebarProps) => {
  const location = useLocation();
  const { can, hasAny, isLoading: isAuthorizationLoading, isSuperAdmin } = useAuthorization();
  const selectedGroupId = useSessionStore((state) => state.selectedGroupId);
  const isGroupMode = Boolean(selectedGroupId);

  const clubsQuery = useQuery({
    queryKey: ["clubs", "list"],
    queryFn: clubsService.getClubs,
  });
  const clubsAccessForbidden =
    axios.isAxiosError(clubsQuery.error) && clubsQuery.error.response?.status === 403;
  const hasNoClubs =
    clubsAccessForbidden || (!clubsQuery.isLoading && !clubsQuery.isError && (clubsQuery.data?.data.length ?? 0) === 0);

  const canRenderNavItem = (item: NavigationItem) => {
    if (isSuperAdmin) return true;
    if (item.requiredFeature && !can(item.requiredFeature)) return false;
    if (item.requiredAnyFeature && !hasAny(item.requiredAnyFeature)) return false;
    return true;
  };

  const sidebarBg = isGroupMode ? "bg-[#150d1e]" : "bg-[#091221]";

  if (hasNoClubs) {
    return (
      <aside className={cn("flex h-screen w-[252px] flex-col", sidebarBg)}>
        <div className="flex items-center justify-between px-4 py-4">
          <AppBrandLogo className="h-8" />
          {onClose && (
            <button onClick={onClose} className="rounded-md p-1 text-[#4a6585] hover:text-[#8fa3bf]">
              <X size={15} />
            </button>
          )}
        </div>
        <nav className="flex-1 px-2.5">
          <NavLink
            to="/clubs/join"
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-[9px] text-[13px] font-medium",
                isActive
                  ? "bg-[#122240] text-white"
                  : "text-white hover:bg-[#0d1a30]",
              )
            }
          >
            <UserPlus size={17} strokeWidth={1.6} className="text-[#4a6585]" />
            <span>Join Club</span>
          </NavLink>
        </nav>
      </aside>
    );
  }

  const visibleItems = navigationItems.filter((item) => {
    if (isGroupMode && !item.groupModeSupported) return false;
    if (env.clubId && item.to === "/clubs") return false;
    if (isSuperAdmin) return true;
    if (isAuthorizationLoading && (item.requiredFeature || item.requiredAnyFeature)) return false;
    return canRenderNavItem(item);
  });

  const groups = navigationCategories
    .map((cat) => ({ cat, items: visibleItems.filter((i) => i.category === cat) }))
    .filter((g) => g.items.length > 0);

  const topItems = groups.filter((g) => g.cat === "General").flatMap((g) => g.items);
  const mainGroups = groups.filter((g) => g.cat !== "General" && g.cat !== "Account" && g.cat !== "Dev");
  const bottomItems = groups.filter((g) => g.cat === "Account" || g.cat === "Dev").flatMap((g) => g.items);

  const renderDirectItem = (item: NavigationItem) => {
    const Icon = item.icon;
    const isActive = item.to === "/"
      ? location.pathname === "/"
      : location.pathname.startsWith(item.to);
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.to === "/"}
        onClick={onClose}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-[9px] text-[13px] font-medium transition-colors duration-75",
          isActive
            ? "bg-[#122240] text-white"
            : "text-white hover:bg-[#0d1a30]",
        )}
      >
        <Icon size={17} strokeWidth={1.6} className="text-white" />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  return (
    <aside className={cn("flex h-screen w-[252px] flex-col transition-colors duration-300", sidebarBg)}>
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-4">
        <AppBrandLogo className="h-8" />
        {onClose && (
          <button onClick={onClose} className="rounded-md p-1 text-[#4a6585] hover:text-[#8fa3bf]">
            <X size={15} />
          </button>
        )}
      </div>

      {/* Top pinned items */}
      <div className="px-2.5 pb-1">
        {topItems.map(renderDirectItem)}
      </div>

      {/* Section label */}
      <div className="px-5 pb-1 pt-4">
        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#3a4f68]">
          Organization Management
        </span>
      </div>

      {/* Main nav groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex flex-col gap-0.5">
          {mainGroups.map((group) => {
            if (group.items.length === 1) {
              return renderDirectItem(group.items[0]);
            }
            const groupIcon = CATEGORY_FIRST_ICON[group.cat] ?? group.items[0].icon;
            return (
              <ExpandableGroup
                key={group.cat}
                category={group.cat}
                items={group.items}
                icon={groupIcon}
                onClose={onClose}
              />
            );
          })}
        </div>

        {/* Bottom direct items */}
        {bottomItems.length > 0 && (
          <div className="mt-3 flex flex-col gap-0.5 border-t border-[#142035] pt-3">
            {bottomItems.map(renderDirectItem)}
          </div>
        )}
      </nav>

      {/* Workspace switcher */}
      <div className="border-t border-[#142035] px-2.5 py-2.5">
        <WorkspaceSwitcher onChanged={onClose} />
      </div>
    </aside>
  );
};
