import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-xl border border-[#d3daea] bg-white px-3 text-sm text-[#0a0a0a] placeholder:text-[#7b87a8] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[#00338d33]",
        className,
      )}
      {...props}
    />
  );
});

Input.displayName = "Input";
