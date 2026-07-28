import { Switch } from "@headlessui/react";
import { cn } from "@/lib/cn";

type ToggleSwitchProps = {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  label?: string;
};

export const ToggleSwitch = ({ enabled, onChange, label }: ToggleSwitchProps) => {
  return (
    <div className="inline-flex items-center gap-3">
      <Switch
        checked={enabled}
        onChange={onChange}
        className={cn(
          "relative inline-flex h-6 w-11 items-center rounded-full transition",
          enabled ? "bg-[var(--color-primary)]" : "bg-[#ccd5e9]",
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 transform rounded-full bg-white transition",
            enabled ? "translate-x-5" : "translate-x-1",
          )}
        />
      </Switch>
      {label ? <span className="text-sm text-[#0a0a0a]">{label}</span> : null}
    </div>
  );
};
