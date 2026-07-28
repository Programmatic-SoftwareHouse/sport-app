import type {
  MacrocyclePeriodizationPayload,
  MacrocyclePhaseCode,
  MacrocycleWeekKey,
} from "@/types/reports";

export const MACROCYCLE_PHASE_ORDER: MacrocyclePhaseCode[] = [
  "ASS",
  "FOU",
  "INT",
  "PEA",
  "REL",
  "RST",
];

export const MACROCYCLE_PHASE_LABELS: Record<MacrocyclePhaseCode, string> = {
  ASS: "Assessment",
  FOU: "Foundation",
  INT: "Intensification",
  PEA: "Peak/Taper",
  REL: "Reload",
  RST: "Rest",
};

export const MACROCYCLE_PHASE_COLORS: Record<MacrocyclePhaseCode, string> = {
  ASS: "#0b72cc",
  FOU: "#16a34a",
  INT: "#ea580c",
  PEA: "#7c3aed",
  REL: "#b91c1c",
  RST: "#4b5563",
};

const weekNumber = (value: string) => Number(value.replace("week", "")) || 0;

export const getOrderedMacrocycleWeeks = (
  weeks: Record<MacrocycleWeekKey, string>,
): MacrocycleWeekKey[] =>
  (Object.keys(weeks) as MacrocycleWeekKey[]).sort(
    (a, b) => weekNumber(a) - weekNumber(b),
  );

export const getMacrocyclePhaseDistribution = (
  payload: MacrocyclePeriodizationPayload,
) => {
  const totals = MACROCYCLE_PHASE_ORDER.reduce(
    (acc, phase) => ({ ...acc, [phase]: 0 }),
    {} as Record<MacrocyclePhaseCode, number>,
  );

  for (const row of payload.rows) {
    for (const value of Object.values(row.values)) {
      totals[value] += 1;
    }
  }

  return MACROCYCLE_PHASE_ORDER.map((phase) => ({
    phase,
    label: MACROCYCLE_PHASE_LABELS[phase],
    count: totals[phase],
    color: MACROCYCLE_PHASE_COLORS[phase],
  }));
};

export const getMacrocycleWeeklyPhaseMix = (
  payload: MacrocyclePeriodizationPayload,
) => {
  const orderedWeeks = getOrderedMacrocycleWeeks(payload.weeks);
  return orderedWeeks.map((week) => {
    const counts = MACROCYCLE_PHASE_ORDER.reduce(
      (acc, phase) => ({ ...acc, [phase]: 0 }),
      {} as Record<MacrocyclePhaseCode, number>,
    );
    for (const row of payload.rows) {
      counts[row.values[week]] += 1;
    }
    return {
      week,
      weekLabel: payload.weeks[week],
      ...counts,
    };
  });
};
