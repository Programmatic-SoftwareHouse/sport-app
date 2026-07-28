import type { PropsWithChildren } from "react";
import { cn } from "@/lib/cn";

type BadgeVariant = "default" | "success" | "warning" | "danger";

type BadgeProps = PropsWithChildren<{
  variant?: BadgeVariant;
  className?: string;
}>;

const variants: Record<BadgeVariant, string> = {
  default: "bg-[#eaf0ff] text-[var(--color-primary)]",
  success: "bg-[#e8f8ef] text-[#166534]",
  warning: "bg-[#fef4dd] text-[#92400e]",
  danger: "bg-[#fde8ea] text-[var(--color-secondary)]",
};

export const Badge = ({ children, variant = "default", className }: BadgeProps) => {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", variants[variant], className)}>
      {children}
    </span>
  );
};
