/**
 * Shared types, constants, and UI components used across all club wizard pages
 * (create, edit, add-sport).
 */
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/cn";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ClubData   = { id: string; name: string; inviteCode: string };
export type SportData  = { id: string; name: string; type: string };
export type InvitedPerson = {
  email: string; firstName: string; lastName: string;
  userId?: string | null; status: "sent" | "error";
};
export type CreatedGroup = { id: string; name: string; parentGroupId?: string | null };
export type CreatedRole  = { id: string; name: string };

export type WizardStepDef = { num: number; label: string; sub: string };

// ─── Constants ────────────────────────────────────────────────────────────────

export const CURRENCIES = [
  { code: "USD", name: "US Dollar" }, { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" }, { code: "JPY", name: "Japanese Yen" },
  { code: "CNY", name: "Chinese Yuan" }, { code: "CHF", name: "Swiss Franc" },
  { code: "CAD", name: "Canadian Dollar" }, { code: "AUD", name: "Australian Dollar" },
  { code: "AED", name: "UAE Dirham" }, { code: "SAR", name: "Saudi Riyal" },
  { code: "QAR", name: "Qatari Riyal" }, { code: "EGP", name: "Egyptian Pound" },
  { code: "MAD", name: "Moroccan Dirham" }, { code: "INR", name: "Indian Rupee" },
  { code: "SGD", name: "Singapore Dollar" }, { code: "KRW", name: "South Korean Won" },
  { code: "BRL", name: "Brazilian Real" }, { code: "MXN", name: "Mexican Peso" },
  { code: "ZAR", name: "South African Rand" }, { code: "TRY", name: "Turkish Lira" },
] as const;

// ─── Sport SVG icons ──────────────────────────────────────────────────────────

type SportIconProps = { size?: number; className?: string };

const SoccerIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6.5 L14.5 9 L13.5 12 L10.5 12 L9.5 9 Z" />
    <line x1="12"  y1="6.5" x2="12"   y2="2"  />
    <line x1="14.5" y1="9"  x2="19.5" y2="7"  />
    <line x1="13.5" y1="12" x2="17.5" y2="16" />
    <line x1="10.5" y1="12" x2="6.5"  y2="16" />
    <line x1="9.5"  y1="9"  x2="4.5"  y2="7"  />
  </svg>
);

const BasketballIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="2" x2="12" y2="22" />
    <path d="M4.5 7.5 Q8 12 4.5 16.5" />
    <path d="M19.5 7.5 Q16 12 19.5 16.5" />
  </svg>
);

const FootballIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M4.5 12 Q5 5 12 2 Q19 5 19.5 12 Q19 19 12 22 Q5 19 4.5 12Z" />
    <line x1="12"  y1="2"  x2="12"   y2="22" />
    <line x1="9.5" y1="9"  x2="14.5" y2="9"  />
    <line x1="9.5" y1="12" x2="14.5" y2="12" />
    <line x1="9.5" y1="15" x2="14.5" y2="15" />
  </svg>
);

const TennisIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M5 7.5 Q10 12 5 16.5" />
    <path d="M19 7.5 Q14 12 19 16.5" />
  </svg>
);

const RugbyIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3.5 12 Q4 5 12 3 Q20 5 20.5 12 Q20 19 12 21 Q4 19 3.5 12Z" />
    <line x1="3.5" y1="12" x2="20.5" y2="12" />
    <line x1="12"  y1="9"  x2="12"   y2="15" />
    <line x1="10"  y1="10.5" x2="14" y2="10.5" />
    <line x1="10"  y1="13.5" x2="14" y2="13.5" />
  </svg>
);

const SwimmingIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="19.5" cy="4.5" r="2" />
    <path d="M13 10 L15.5 5 L19.5 6.5" />
    <path d="M2 11 Q5 8.5 8 11 Q11 13.5 14 11 Q17 8.5 22 10.5" />
    <path d="M2 16 Q5 13.5 8 16 Q11 18.5 14 16 Q17 13.5 22 15.5" />
  </svg>
);

const AthleticsIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="15" cy="4" r="2" />
    <path d="M15 6 L13 11 L15 15" />
    <path d="M13 11 L9 10" />
    <path d="M13 11 L17 9" />
    <path d="M15 15 L12 20" />
    <path d="M15 15 L18 21" />
    <path d="M9 10 L7 7" />
  </svg>
);

const CricketIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="16" y1="3" x2="12" y2="9" />
    <path d="M12 9 L7 19 Q9 21.5 11 20 L17 11 Z" />
    <circle cx="19" cy="16" r="2.5" />
  </svg>
);

const HockeyIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M6 3 L14 14" />
    <path d="M14 14 L14 18 Q14 20.5 18 20.5 L21 20.5" />
    <ellipse cx="8" cy="20" rx="3" ry="1.5" />
  </svg>
);

const VolleyballIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2 Q20 8 15 14" />
    <path d="M15 14 Q7 19 3 13" />
    <path d="M3 13 Q3 4 12 2" />
  </svg>
);

const OtherIcon = ({ size = 20, className }: SportIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none" className={className}>
    <circle cx="5"  cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);

// ─── Sport type definitions ───────────────────────────────────────────────────

export type SportTypeDef = {
  type: string;
  Icon: React.FC<SportIconProps>;
  enabled: boolean;
};

export const SPORT_TYPES: SportTypeDef[] = [
  { type: "Soccer",     Icon: SoccerIcon,     enabled: true  },
  { type: "Basketball", Icon: BasketballIcon,  enabled: true  },
  { type: "Football",   Icon: FootballIcon,   enabled: false },
  { type: "Tennis",     Icon: TennisIcon,     enabled: false },
  { type: "Rugby",      Icon: RugbyIcon,      enabled: false },
  { type: "Swimming",   Icon: SwimmingIcon,   enabled: false },
  { type: "Athletics",  Icon: AthleticsIcon,  enabled: false },
  { type: "Cricket",    Icon: CricketIcon,    enabled: false },
  { type: "Hockey",     Icon: HockeyIcon,     enabled: false },
  { type: "Volleyball", Icon: VolleyballIcon, enabled: false },
  { type: "Other",      Icon: OtherIcon,      enabled: false },
];

export const IMAGE_FORMATS = [
  "jpg", "jpeg", "png", "webp", "gif", "svg", "avif", "bmp",
] as const;
export type ImageFormat = (typeof IMAGE_FORMATS)[number];

export const COUNTRIES = [
  { code: "AF", name: "Afghanistan" }, { code: "AL", name: "Albania" },
  { code: "DZ", name: "Algeria" }, { code: "AR", name: "Argentina" },
  { code: "AM", name: "Armenia" }, { code: "AU", name: "Australia" },
  { code: "AT", name: "Austria" }, { code: "AZ", name: "Azerbaijan" },
  { code: "BH", name: "Bahrain" }, { code: "BD", name: "Bangladesh" },
  { code: "BY", name: "Belarus" }, { code: "BE", name: "Belgium" },
  { code: "BZ", name: "Belize" }, { code: "BR", name: "Brazil" },
  { code: "BN", name: "Brunei" }, { code: "BG", name: "Bulgaria" },
  { code: "CA", name: "Canada" }, { code: "CL", name: "Chile" },
  { code: "CN", name: "China" }, { code: "CO", name: "Colombia" },
  { code: "HR", name: "Croatia" }, { code: "CZ", name: "Czech Republic" },
  { code: "DK", name: "Denmark" }, { code: "EC", name: "Ecuador" },
  { code: "EG", name: "Egypt" }, { code: "EE", name: "Estonia" },
  { code: "ET", name: "Ethiopia" }, { code: "FI", name: "Finland" },
  { code: "FR", name: "France" }, { code: "GE", name: "Georgia" },
  { code: "DE", name: "Germany" }, { code: "GH", name: "Ghana" },
  { code: "GR", name: "Greece" }, { code: "HU", name: "Hungary" },
  { code: "IN", name: "India" }, { code: "ID", name: "Indonesia" },
  { code: "IR", name: "Iran" }, { code: "IQ", name: "Iraq" },
  { code: "IE", name: "Ireland" }, { code: "IL", name: "Israel" },
  { code: "IT", name: "Italy" }, { code: "JP", name: "Japan" },
  { code: "JO", name: "Jordan" }, { code: "KZ", name: "Kazakhstan" },
  { code: "KE", name: "Kenya" }, { code: "KW", name: "Kuwait" },
  { code: "LV", name: "Latvia" }, { code: "LB", name: "Lebanon" },
  { code: "LY", name: "Libya" }, { code: "LT", name: "Lithuania" },
  { code: "LU", name: "Luxembourg" }, { code: "MY", name: "Malaysia" },
  { code: "MX", name: "Mexico" }, { code: "MA", name: "Morocco" },
  { code: "NL", name: "Netherlands" }, { code: "NZ", name: "New Zealand" },
  { code: "NG", name: "Nigeria" }, { code: "NO", name: "Norway" },
  { code: "OM", name: "Oman" }, { code: "PK", name: "Pakistan" },
  { code: "PS", name: "Palestine" }, { code: "PA", name: "Panama" },
  { code: "PE", name: "Peru" }, { code: "PH", name: "Philippines" },
  { code: "PL", name: "Poland" }, { code: "PT", name: "Portugal" },
  { code: "QA", name: "Qatar" }, { code: "RO", name: "Romania" },
  { code: "RU", name: "Russia" }, { code: "SA", name: "Saudi Arabia" },
  { code: "SN", name: "Senegal" }, { code: "RS", name: "Serbia" },
  { code: "SG", name: "Singapore" }, { code: "ZA", name: "South Africa" },
  { code: "KR", name: "South Korea" }, { code: "ES", name: "Spain" },
  { code: "SE", name: "Sweden" }, { code: "CH", name: "Switzerland" },
  { code: "SY", name: "Syria" }, { code: "TW", name: "Taiwan" },
  { code: "TZ", name: "Tanzania" }, { code: "TH", name: "Thailand" },
  { code: "TN", name: "Tunisia" }, { code: "TR", name: "Turkey" },
  { code: "UA", name: "Ukraine" }, { code: "AE", name: "United Arab Emirates" },
  { code: "GB", name: "United Kingdom" }, { code: "US", name: "United States" },
  { code: "UY", name: "Uruguay" }, { code: "UZ", name: "Uzbekistan" },
  { code: "VE", name: "Venezuela" }, { code: "VN", name: "Vietnam" },
  { code: "YE", name: "Yemen" }, { code: "ZM", name: "Zambia" },
  { code: "ZW", name: "Zimbabwe" },
] as const;

// ─── Shared input components ──────────────────────────────────────────────────

export const CurrencyCombobox = ({
  value, onChange, onBlur, error,
}: { value: string; onChange: (v: string) => void; onBlur?: () => void; error?: boolean }) => {
  const [query, setQuery] = useState("");
  const filtered = query.trim() === ""
    ? CURRENCIES
    : CURRENCIES.filter(c =>
        c.code.toLowerCase().includes(query.toLowerCase()) ||
        c.name.toLowerCase().includes(query.toLowerCase()));
  const display = (code: string) => {
    const m = CURRENCIES.find(c => c.code === code);
    return m ? `${m.code} — ${m.name}` : code;
  };
  return (
    <Combobox value={value} onChange={(v: string | null) => { if (v) onChange(v); }} onClose={() => setQuery("")}>
      <div className="relative">
        <ComboboxInput
          className={cn(
            "h-10 w-full rounded-lg border bg-white px-3 pr-9 text-sm focus:outline-none focus:ring-2",
            error ? "border-red-300 focus:ring-red-100" : "border-gray-200 focus:border-gray-400 focus:ring-gray-100",
          )}
          displayValue={display}
          onChange={e => setQuery(e.target.value)}
          onBlur={onBlur}
          placeholder="Search currency…"
          autoComplete="off"
        />
        <ComboboxButton className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
          <ChevronDown size={14} />
        </ComboboxButton>
        <ComboboxOptions anchor="bottom start"
          className="z-50 mt-1.5 max-h-52 w-[var(--input-width)] overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-2xl focus:outline-none">
          {filtered.length === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-400">Nothing found for "{query}"</p>
          ) : filtered.map(c => (
            <ComboboxOption key={c.code} value={c.code}
              className={({ focus }) => cn("flex cursor-pointer items-center gap-3 px-3 py-2 text-sm", focus && "bg-gray-50")}>
              {({ selected }) => (
                <>
                  <span className="w-4 shrink-0">{selected && <Check size={12} strokeWidth={2.5} className="text-gray-900" />}</span>
                  <span className="w-10 shrink-0 font-mono text-[12px] font-bold text-gray-700">{c.code}</span>
                  <span className="text-gray-500">{c.name}</span>
                </>
              )}
            </ComboboxOption>
          ))}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
};

export const CountryCombobox = ({
  value, onChange, onBlur, error,
}: { value: string; onChange: (v: string) => void; onBlur?: () => void; error?: boolean }) => {
  const [query, setQuery] = useState("");
  const filtered = query.trim() === ""
    ? COUNTRIES
    : COUNTRIES.filter(c =>
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.code.toLowerCase().includes(query.toLowerCase()));
  const display = (code: string) => {
    const m = COUNTRIES.find(c => c.code === code);
    return m ? m.name : code;
  };
  return (
    <Combobox value={value} onChange={(v: string | null) => { if (v) onChange(v); }} onClose={() => setQuery("")}>
      <div className="relative">
        <ComboboxInput
          className={cn(
            "h-10 w-full rounded-lg border bg-white px-3 pr-9 text-sm focus:outline-none focus:ring-2",
            error ? "border-red-300 focus:ring-red-100" : "border-gray-200 focus:border-gray-400 focus:ring-gray-100",
          )}
          displayValue={display}
          onChange={e => setQuery(e.target.value)}
          onBlur={onBlur}
          placeholder="Search country…"
          autoComplete="off"
        />
        <ComboboxButton className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
          <ChevronDown size={14} />
        </ComboboxButton>
        <ComboboxOptions anchor="bottom start"
          className="z-50 mt-1.5 max-h-52 w-[var(--input-width)] overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-2xl focus:outline-none">
          {filtered.length === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-400">Nothing found for "{query}"</p>
          ) : filtered.map(c => (
            <ComboboxOption key={c.code} value={c.code}
              className={({ focus }) => cn("flex cursor-pointer items-center gap-3 px-3 py-2 text-sm", focus && "bg-gray-50")}>
              {({ selected }) => (
                <>
                  <span className="w-4 shrink-0">{selected && <Check size={12} strokeWidth={2.5} className="text-gray-900" />}</span>
                  <span className="w-8 shrink-0 font-mono text-[12px] font-bold text-gray-500">{c.code}</span>
                  <span className="text-gray-700">{c.name}</span>
                </>
              )}
            </ComboboxOption>
          ))}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
};

export const FormatPicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const selected: ImageFormat[] = (value || "")
    .split(",").map(f => f.trim()).filter((f): f is ImageFormat => IMAGE_FORMATS.includes(f as ImageFormat));
  const toggle = (fmt: ImageFormat) => {
    const next = selected.includes(fmt) ? selected.filter(f => f !== fmt) : [...selected, fmt];
    onChange(next.join(","));
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {IMAGE_FORMATS.map(fmt => (
        <button key={fmt} type="button" onClick={() => toggle(fmt)}
          className={cn(
            "rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors",
            selected.includes(fmt) ? "bg-gray-900 text-white" : "border border-gray-200 text-gray-500 hover:border-gray-400 hover:text-gray-800",
          )}>
          .{fmt}
        </button>
      ))}
    </div>
  );
};

export const ColorSwatch = ({
  label, value, onChange, onBlur,
}: { label: string; value: string; onChange: (v: string) => void; onBlur?: () => void }) => {
  const valid = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 transition-shadow focus-within:ring-2 focus-within:ring-gray-100">
      <label className="relative shrink-0 cursor-pointer">
        <span className="block h-9 w-9 rounded-lg border border-black/10 shadow-sm"
          style={{ background: valid ? value : "#e5e7eb" }} />
        <input type="color" value={valid ? value : "#e5e7eb"} onChange={e => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
      <div className="flex-1 min-w-0">
        <p className="mb-0.5 text-[11px] text-gray-400">{label}</p>
        <div className="flex items-center gap-0.5">
          <span className="text-sm text-gray-400">#</span>
          <input type="text" value={value.replace(/^#/, "")} onChange={e => onChange(`#${e.target.value}`)}
            onBlur={onBlur} maxLength={6} placeholder="1a2b3c"
            className="w-full bg-transparent font-mono text-sm font-semibold text-gray-900 placeholder-gray-300 focus:outline-none" />
        </div>
      </div>
    </div>
  );
};

export const FieldErr = ({ msg }: { msg?: string }) =>
  msg ? <p className="mt-1 text-[11px] text-red-500">{msg}</p> : null;

// ─── Wizard top header ────────────────────────────────────────────────────────

export const WizardHeader = ({
  steps, current, done,
}: { steps: WizardStepDef[]; current: number; done: boolean }) => (
  <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-100 bg-white px-5">
    <div className="flex items-center gap-3">
      <img src="/logo_white.svg" alt="Sports+" className="h-9 w-auto invert" />
      <span className="hidden text-sm font-medium text-gray-400 sm:block">Club setup</span>
    </div>

    {!done && (
      <div className="flex items-center gap-1.5">
        {steps.map(s => (
          <div key={s.num}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              s.num < current  && "w-6 bg-gray-900",
              s.num === current && "w-10 bg-[var(--color-primary)]",
              s.num > current  && "w-4 bg-gray-200",
            )}
          />
        ))}
      </div>
    )}

    <Link to="/clubs"
      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800">
      <X size={14} />
      <span className="hidden sm:inline">Exit</span>
    </Link>
  </header>
);

// ─── Left step panel ──────────────────────────────────────────────────────────

export const StepPanel = ({
  steps, current, done, club, sport,
}: {
  steps: WizardStepDef[];
  current: number;
  done: boolean;
  club: ClubData | null;
  sport: SportData | null;
}) => (
  <aside className="hidden w-[240px] shrink-0 flex-col border-r border-gray-100 bg-white lg:flex">
    <div className="flex flex-1 flex-col px-6 py-8">
      <nav className="flex-1 space-y-0.5">
        {steps.map((s, i) => {
          const complete = done || s.num < current;
          const active   = !done && s.num === current;
          return (
            <div key={s.num}>
              <div className={cn(
                "flex items-start gap-3 rounded-xl px-3 py-3 transition-colors",
                active && "bg-[var(--color-primary)]/6",
              )}>
                <div className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                  complete && "bg-gray-900 text-white",
                  active   && "bg-[var(--color-primary)] text-white shadow-md shadow-[var(--color-primary)]/30",
                  !complete && !active && "border border-gray-200 text-gray-300",
                )}>
                  {complete ? <Check size={11} strokeWidth={3} /> : s.num}
                </div>
                <div className={cn("min-w-0", !complete && !active && "opacity-50")}>
                  <p className={cn(
                    "text-[13px] font-semibold leading-tight",
                    active ? "text-[var(--color-primary)]" : complete ? "text-gray-700" : "text-gray-400",
                  )}>
                    {s.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-400">{s.sub}</p>
                </div>
              </div>
              {i < steps.length - 1 && (
                <div className={cn("ml-[22px] h-3 w-px", complete ? "bg-gray-300" : "bg-gray-100")} />
              )}
            </div>
          );
        })}
      </nav>

      {club && (
        <div className="mt-4 space-y-2 border-t border-gray-100 pt-4">
          <div className="rounded-xl bg-gray-50 px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">Club</p>
            <p className="mt-0.5 truncate text-[13px] font-semibold text-gray-900">{club.name}</p>
          </div>
          {sport && (
            <div className="rounded-xl bg-gray-50 px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">Sport</p>
              <p className="mt-0.5 truncate text-[13px] font-semibold text-gray-900">{sport.name}</p>
              <p className="text-[11px] text-gray-400">{sport.type}</p>
            </div>
          )}
        </div>
      )}
    </div>
  </aside>
);

// ─── Step shell ───────────────────────────────────────────────────────────────

export const StepShell = ({
  stepNum, total, title, desc, footer, children,
}: {
  stepNum: number; total: number; title: string; desc: string;
  footer: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="flex flex-1 flex-col overflow-hidden">
    <div className="shrink-0 border-b border-gray-100 px-8 py-6">
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
        Step {stepNum} of {total}
      </p>
      <h2 className="text-xl font-bold tracking-tight text-gray-900">{title}</h2>
      <p className="mt-0.5 text-sm text-gray-500">{desc}</p>
    </div>
    <div className="flex-1 overflow-y-auto px-8 py-6">{children}</div>
    <div className="shrink-0 border-t border-gray-100 bg-white px-8 py-4">{footer}</div>
  </div>
);

// ─── After-save choice row ────────────────────────────────────────────────────

/**
 * Shown in the footer after a step has been saved, letting the user choose
 * whether to close the wizard or continue to the next step.
 */
export const SavedChoiceRow = ({
  label = "Saved successfully",
  closeLabel = "Exit wizard",
  continueLabel = "Continue",
  onClose,
  onContinue,
}: {
  label?: string;
  closeLabel?: string;
  continueLabel?: string;
  onClose: () => void;
  onContinue: () => void;
}) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-2 text-sm font-medium text-emerald-600">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100">
        <Check size={11} strokeWidth={3} />
      </span>
      {label}
    </div>
    <div className="flex items-center gap-2">
      <button onClick={onClose}
        className="rounded-lg border border-gray-200 px-4 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50">
        {closeLabel}
      </button>
      <button onClick={onContinue}
        className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-gray-700">
        {continueLabel}
        <ArrowLeft size={13} className="rotate-180" />
      </button>
    </div>
  </div>
);

// ─── Footer row ───────────────────────────────────────────────────────────────

export const FooterRow = ({
  onBack, onSkip, skipLabel = "Skip for now", primary,
}: { onBack?: () => void; onSkip?: () => void; skipLabel?: string; primary: React.ReactNode }) => (
  <div className="flex items-center justify-between">
    <div>
      {onBack && (
        <button onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-400 transition-colors hover:text-gray-700">
          <ArrowLeft size={13} /> Back
        </button>
      )}
    </div>
    <div className="flex items-center gap-3">
      {onSkip && (
        <button onClick={onSkip} className="text-sm text-gray-400 transition-colors hover:text-gray-600">
          {skipLabel}
        </button>
      )}
      {primary}
    </div>
  </div>
);
