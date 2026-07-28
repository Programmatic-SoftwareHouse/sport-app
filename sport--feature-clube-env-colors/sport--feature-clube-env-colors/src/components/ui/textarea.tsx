import { forwardRef } from "react";
import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "min-h-28 w-full rounded-xl border border-[#d3daea] bg-white px-3 py-2 text-sm text-[#0a0a0a] placeholder:text-[#7b87a8] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[#00338d33]",
        className,
      )}
      {...props}
    />
  ),
);

Textarea.displayName = "Textarea";
