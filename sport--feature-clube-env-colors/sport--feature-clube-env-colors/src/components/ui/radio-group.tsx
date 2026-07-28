import { Radio, RadioGroup as HRadioGroup } from "@headlessui/react";
import { cn } from "@/lib/cn";

type Option = { label: string; value: string };

type RadioGroupProps = {
  label?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
};

export const RadioGroup = ({ label, options, value, onChange }: RadioGroupProps) => {
  return (
    <div className="space-y-2">
      {label ? <p className="text-sm font-medium text-[#0a0a0a]">{label}</p> : null}
      <HRadioGroup value={value} onChange={onChange} className="flex flex-wrap gap-3">
        {options.map((option) => (
          <Radio
            key={option.value}
            value={option.value}
            className={({ checked }) =>
              cn(
                "cursor-pointer rounded-xl border px-3 py-2 text-sm",
                checked
                  ? "border-[var(--color-primary)] bg-[#eef3ff] text-[var(--color-primary)]"
                  : "border-[#c9d3e8] bg-white text-[#0a0a0a]",
              )
            }
          >
            {option.label}
          </Radio>
        ))}
      </HRadioGroup>
    </div>
  );
};
