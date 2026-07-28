import { Link, useLocation } from "react-router-dom";
import { env } from "@/lib/env";

const formatSegment = (segment: string) =>
  segment
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const formatShortId = (value: string) => `${value.slice(0, 8)}…${value.slice(-4)}`;

export const Breadcrumbs = () => {
  const { pathname } = useLocation();
  const segments = pathname.split("/").filter(Boolean);

  const getLabel = (segment: string, index: number) => {
    const parent = segments[index - 1];
    const matchesEnvClub =
      env.clubId && segment.toLowerCase() === env.clubId.toLowerCase() && parent === "clubs";
    if (matchesEnvClub && env.clubName) {
      return env.clubName;
    }
    if (UUID_PATTERN.test(segment)) {
      if (parent === "clubs") {
        return env.clubName ?? formatShortId(segment);
      }
      return formatShortId(segment);
    }
    return formatSegment(segment);
  };

  return (
    <div className="mb-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#7a88a9]">Sports+ Platform</p>
      <div className="mt-1 flex flex-wrap items-center gap-1 text-sm">
        <Link to="/" className="font-medium text-[var(--color-primary)]">
          Home
        </Link>
        {segments.map((segment, index) => {
          const to = `/${segments.slice(0, index + 1).join("/")}`;
          const isLast = index === segments.length - 1;
          const label = getLabel(segment, index);
          return (
            <span key={to} className="flex items-center gap-1">
              <span className="text-[#9cabc8]">/</span>
              {isLast ? (
                <span className="font-medium text-[#415073]">{label}</span>
              ) : (
                <Link to={to} className="text-[var(--color-primary)]">
                  {label}
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
};
