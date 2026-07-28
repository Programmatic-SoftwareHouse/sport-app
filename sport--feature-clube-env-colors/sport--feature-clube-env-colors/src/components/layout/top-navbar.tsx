import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, MenuIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { useAuth } from "@/features/auth/use-auth";
import { profileService } from "@/services/profile.service";

type TopNavbarProps = {
  onOpenMobileMenu: () => void;
};

export const TopNavbar = ({ onOpenMobileMenu }: TopNavbarProps) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });

  const userName = profileQuery.data?.data.userName ?? "User";
  const nameParts = userName.trim().split(/\s+/).filter(Boolean);
  const initials =
    nameParts.length >= 2
      ? nameParts
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? "")
          .join("")
      : userName.slice(0, 2).toUpperCase() || "U";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#e3e8f2] bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-3">
        <Button variant="ghost" className="lg:hidden" onClick={onOpenMobileMenu}>
          <MenuIcon size={18} />
        </Button>
        <div className="hidden max-w-sm flex-1 md:block">
          <SearchInput placeholder="Search clubs, players, chats..." />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Menu as="div" className="relative">
            <MenuButton className="inline-flex items-center gap-2 rounded-xl border border-[#d6deee] px-3 py-2 text-sm text-[var(--color-tertiary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e8eefc] text-xs font-semibold text-[#27426f]">
                {initials}
              </span>
              {userName}
              <ChevronDown size={14} />
            </MenuButton>
            <MenuItems anchor="bottom end" className="z-40 mt-2 w-40 rounded-xl border border-[#d6deee] bg-white p-1 shadow-lg">
              <MenuItem>
                {({ focus }) => (
                  <button
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${focus ? "bg-[#eef3ff]" : ""}`}
                    onClick={() => navigate("/profile")}
                  >
                    Profile
                  </button>
                )}
              </MenuItem>
              <MenuItem>
                {({ focus }) => (
                  <button
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${focus ? "bg-[#eef3ff]" : ""}`}
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                )}
              </MenuItem>
            </MenuItems>
          </Menu>
        </div>
      </div>
    </header>
  );
};
