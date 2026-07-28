import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from "@headlessui/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export type SelectOption = { label: string; value: string };

type SelectProps = {
  options: SelectOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export const Select = ({ options, value, onChange, placeholder = "Select..." }: SelectProps) => {
  const selected = options.find((option) => option.value === value);

  return (
    <Listbox value={value} onChange={onChange}>
      <div className="relative">
        <ListboxButton className="h-10 w-full rounded-xl border border-[#d3daea] bg-white px-3 text-left text-sm text-[#0a0a0a] focus:border-[var(--color-primary)] focus:outline-none">
          <span className="flex items-center justify-between">
            <span>{selected?.label ?? placeholder}</span>
            <ChevronDown size={16} className="text-[#7b87a8]" />
          </span>
        </ListboxButton>
        <ListboxOptions className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-[#d3daea] bg-white p-1 shadow-lg focus:outline-none">
          {options.map((option) => (
            <ListboxOption
              key={option.value}
              value={option.value}
              className={({ focus }) =>
                cn(
                  "cursor-pointer rounded-lg px-3 py-2 text-sm text-[#0a0a0a]",
                  focus && "bg-[#e7eefc]",
                )
              }
            >
              {option.label}
            </ListboxOption>
          ))}
        </ListboxOptions>
      </div>
    </Listbox>
  );
};
