import { Navigate, Outlet } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { AppBrandLogo } from "@/components/layout/app-brand-logo";

export const AuthLayout = () => {
  const token = useSessionStore((state) => state.token);

  if (token) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel — image side, desktop only */}
      <div className="relative hidden lg:flex lg:w-1/2 xl:w-3/5">
        <img src="/bg.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#002244]/65" />
        <div className="relative flex flex-col justify-between p-12 text-white">
          <AppBrandLogo className="h-14 opacity-100" />
          <div>
            <h2 className="text-4xl font-bold leading-snug">
              Manage your club.
              <br />
              Dominate the game.
            </h2>
            <p className="mt-4 max-w-sm text-base text-white/65">
              Fixtures, communication, and operations — all in one platform built for modern sports clubs.
            </p>
          </div>
          <p className="text-xs text-white/35">© {new Date().getFullYear()} Sports+ Platform</p>
        </div>
      </div>

      {/* Right panel — form side */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-12 lg:px-16">
        {/* Mobile background */}
        <div className="absolute inset-0 lg:hidden">
          <img src="/bg.webp" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[#002244]/72" />
        </div>

        <div className="relative w-full max-w-md">
          {/* Logo — mobile (white) */}
          <div className="mb-8 flex justify-center lg:hidden">
            <AppBrandLogo className="h-14 opacity-100" />
          </div>

          {/* Logo — desktop (blue) */}
          <div className="mb-8 hidden lg:flex">
            <AppBrandLogo className="h-14 opacity-100" />
          </div>

          {/* Card */}
          <div className="rounded-2xl bg-white px-10 py-11 shadow-2xl ring-1 ring-black/5">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};
