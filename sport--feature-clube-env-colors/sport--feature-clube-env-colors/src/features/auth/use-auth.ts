import { useSessionStore } from "@/app/store";

export const useAuth = () => {
  const token = useSessionStore((state) => state.token);
  const setToken = useSessionStore((state) => state.setToken);
  const clearTenantSelection = useSessionStore((state) => state.clearTenantSelection);

  const logout = () => {
    setToken(null);
    localStorage.removeItem("sports_token");
    clearTenantSelection();
  };

  return {
    isAuthenticated: Boolean(token),
    token,
    setToken,
    logout,
  };
};
