import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSessionStore } from "@/app/store";

export const WizardLayout = () => {
  const token    = useSessionStore((state) => state.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return (
    <div className="h-screen overflow-hidden bg-white">
      <Outlet />
    </div>
  );
};
