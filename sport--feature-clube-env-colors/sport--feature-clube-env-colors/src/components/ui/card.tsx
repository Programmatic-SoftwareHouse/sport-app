import type { PropsWithChildren } from "react";
import { cn } from "@/lib/cn";

type CardProps = PropsWithChildren<{
  className?: string;
}>;

export const Card = ({ children, className }: CardProps) => {
  return <article className={cn("rounded-2xl border border-[#dde3f0] bg-white p-5 shadow-sm", className)}>{children}</article>;
};
