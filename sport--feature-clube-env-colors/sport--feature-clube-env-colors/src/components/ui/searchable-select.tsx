import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions } from "@headlessui/react";
import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

export type SearchableSelectOption = { label: string; value: string };

type SearchableSelectProps = {
  options: SearchableSelectOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export const SearchableSelect = ({
  options,
  value,
  onChange,
  placeholder = "Search...",
}: SearchableSelectProps) => {
  const [query, setQuery] = useState("");

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <Combobox
      value={selected}
      onChange={(option) => {
        onChange(option?.value ?? "");
        setQuery("");
      }}
      onClose={() => setQuery("")}
    >
      <div className="relative">
        <div className="flex h-10 w-full items-center rounded-xl border border-[#d3daea] bg-white px-3 focus-within:border-[var(--color-primary)] focus-within:ring-1 focus-within:ring-[var(--color-primary)]">
          <Search className="mr-2 h-3.5 w-3.5 flex-shrink-0 text-[#8896b3]" />
          <ComboboxInput
            className="flex-1 bg-transparent text-sm text-[#0a0a0a] placeholder-[#8896b3] focus:outline-none"
            displayValue={(option: SearchableSelectOption | null) => option?.label ?? ""}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
          />
          <ComboboxButton className="ml-1 flex-shrink-0 text-[#7b87a8]">
            <ChevronDown size={16} />
          </ComboboxButton>
        </div>

        <ComboboxOptions className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-[#d3daea] bg-white p-1 shadow-lg focus:outline-none">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-sm text-[#8896b3]">No results found.</div>
          ) : (
            filtered.map((option) => (
              <ComboboxOption
                key={option.value}
                value={option}
                className={({ focus }) =>
                  cn(
                    "flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm text-[#0a0a0a]",
                    focus && "bg-[#e7eefc]",
                  )
                }
              >
                {({ selected: isSelected }) => (
                  <>
                    <span>{option.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />}
                  </>
                )}
              </ComboboxOption>
            ))
          )}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
};
