import type { InputHTMLAttributes } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: string;
};

export const Checkbox = ({ className, label, ...props }: CheckboxProps) => {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-2.5 text-sm text-[var(--color-tertiary)] select-none",
        props.disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
      )}
    >
      <span className="relative">
        <input type="checkbox" className={cn("peer sr-only", className)} {...props} />
        <span
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-md border bg-white shadow-sm transition-all",
            "border-[#bfcbe3] peer-hover:border-[var(--color-primary)]/70",
            "peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-primary)]/35",
            "peer-checked:border-[var(--color-primary)] peer-checked:bg-[var(--color-primary)]",
            "[&>svg]:scale-90 [&>svg]:opacity-0 [&>svg]:transition-all peer-checked:[&>svg]:scale-100 peer-checked:[&>svg]:opacity-100",
            "peer-disabled:border-[#d8dfef] peer-disabled:bg-[#eef2fb]",
          )}
        >
          <Check size={13} className="text-white" />
        </span>
      </span>
      {label}
    </label>
  );
};
