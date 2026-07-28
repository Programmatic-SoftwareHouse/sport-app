import type {
  MacrocyclePeriodizationPayload,
  MacrocyclePhaseCode,
  MacrocycleWeekKey,
  MesocycleMonthlyPlanPayload,
  MesocycleRow,
  PlayerTestingPerformancePayload,
  ReportType,
} from "@/types/reports";

// ─── Report type configuration registry ──────────────────────────────────────
// Add a new entry here when introducing additional report types.
// `chartsSupported` controls whether the charts section is rendered in the
// report detail view. Each report type manages its own chart component.

export type ReportTypeConfig = {
  displayTitle: string;
  chartsSupported: boolean;
};

export const reportTypeConfig: Record<ReportType, ReportTypeConfig> = {
  mesocycle_monthly_plan: {
    displayTitle: "Monthly Plan / Mesocycle",
    chartsSupported: true,
  },
  macrocycle_periodization: {
    displayTitle: "Macrocycle Periodization",
    chartsSupported: true,
  },
  player_testing_performance_tracking: {
    displayTitle: "Player Testing & Performance Tracking",
    chartsSupported: true,
  },
};

export const defaultWeekLabels = {
  week1: "Assessment",
  week2: "Foundation",
  week3: "Intensification",
  week4: "Reload",
  week5: "Optional",
} as const;

const withEmptyValues = (rows: Array<Omit<MesocycleRow, "values">>): MesocycleRow[] =>
  rows.map((row) => ({
    ...row,
    values: {
      week1: row.inputKind === "boolean" ? false : null,
      week2: row.inputKind === "boolean" ? false : null,
      week3: row.inputKind === "boolean" ? false : null,
      week4: row.inputKind === "boolean" ? false : null,
      week5: row.inputKind === "boolean" ? false : null,
    },
  }));

export const reportTypeOptions: Array<{ value: ReportType; label: string }> = [
  { value: "mesocycle_monthly_plan", label: "Monthly Plan / Mesocycle" },
  { value: "macrocycle_periodization", label: "Macrocycle Periodization" },
  { value: "player_testing_performance_tracking", label: "Player Testing & Performance Tracking" },
];

export const createDefaultMesocyclePayload = (month: string): MesocycleMonthlyPlanPayload => ({
  metadata: {
    month,
    phase: "",
    coach: "",
    groupName: "",
    notes: "",
  },
  weeks: {
    ...defaultWeekLabels,
  },
  sections: {
    physical: withEmptyValues([
      { key: "totalVolumeMinutes", label: "Total volume", metricNote: "Minutes", inputKind: "number" },
      { key: "highIntensityPercent", label: "High intensity %", metricNote: "Percent", inputKind: "number" },
      { key: "aerobicBaseSessions", label: "Aerobic base sessions", metricNote: "Count", inputKind: "number" },
      { key: "strengthGymSessions", label: "Strength & gym", metricNote: "Count", inputKind: "number" },
      { key: "saqSpeedSessions", label: "SAQ / speed", metricNote: "Count", inputKind: "number" },
      { key: "recoverySessions", label: "Recovery sessions", metricNote: "Count", inputKind: "number" },
    ]),
    technical: withEmptyValues([
      { key: "ballWorkMinutes", label: "Ball work", metricNote: "Minutes", inputKind: "number" },
      { key: "oneVOneTwoVTwoDrills", label: "1v1 / 2v2 drills", metricNote: "Count", inputKind: "number" },
      { key: "setPieces", label: "Set pieces", metricNote: "Count", inputKind: "number" },
      { key: "videoAnalysis", label: "Video analysis", metricNote: "Minutes", inputKind: "number" },
    ]),
    tactical: withEmptyValues([
      { key: "positionalPlay", label: "Positional play", metricNote: "Sessions", inputKind: "number" },
      { key: "gameScenarios", label: "Game scenarios", metricNote: "Sessions", inputKind: "number" },
      { key: "matchScrimmage", label: "Match / scrimmage", metricNote: "Sessions", inputKind: "number" },
    ]),
    testingData: withEmptyValues([
      { key: "sprintTest", label: "Sprint test", metricNote: "Completed", inputKind: "boolean" },
      { key: "yoYoOr3015Test", label: "Yo-Yo / 30-15 test", metricNote: "Completed", inputKind: "boolean" },
      { key: "cmjJumpTest", label: "CMJ jump test", metricNote: "Completed", inputKind: "boolean" },
      { key: "bodyComposition", label: "Body composition", metricNote: "Completed", inputKind: "boolean" },
      { key: "gpsReview", label: "GPS review", metricNote: "Completed", inputKind: "boolean" },
      { key: "playerReports", label: "Player reports", metricNote: "Completed", inputKind: "boolean" },
    ]),
    wellness: withEmptyValues([
      { key: "rpeTarget", label: "RPE target", metricNote: "Value", inputKind: "number" },
      { key: "recoveryDay", label: "Recovery day", metricNote: "Label", inputKind: "text" },
      { key: "iceBathRecovery", label: "Ice bath / recovery", metricNote: "Sessions", inputKind: "number" },
    ]),
    coachNotes: "",
  },
});

const macrocycleWeekKeys: MacrocycleWeekKey[] = [
  "week1",
  "week2",
  "week3",
  "week4",
  "week5",
  "week6",
  "week7",
  "week8",
  "week9",
  "week10",
  "week11",
  "week12",
  "week13",
];

const phaseTimeline: Record<MacrocycleWeekKey, MacrocyclePhaseCode> = {
  week1: "ASS",
  week2: "ASS",
  week3: "FOU",
  week4: "FOU",
  week5: "FOU",
  week6: "INT",
  week7: "INT",
  week8: "INT",
  week9: "INT",
  week10: "PEA",
  week11: "PEA",
  week12: "PEA",
  week13: "REL",
};

const fillWeeks = (override?: Partial<Record<MacrocycleWeekKey, MacrocyclePhaseCode>>): Record<MacrocycleWeekKey, MacrocyclePhaseCode> =>
  macrocycleWeekKeys.reduce(
    (acc, week) => {
      acc[week] = override?.[week] ?? phaseTimeline[week];
      return acc;
    },
    {} as Record<MacrocycleWeekKey, MacrocyclePhaseCode>,
  );

export const createDefaultMacrocyclePayload = (month: string): MacrocyclePeriodizationPayload => ({
  metadata: {
    month,
    cycleLabel: "Year 1 (April - May - June)",
    coach: "",
    groupName: "G1 2014",
    notes: "",
  },
  weeks: {
    week1: "W1",
    week2: "W2",
    week3: "W3",
    week4: "W4",
    week5: "W5",
    week6: "W6",
    week7: "W7",
    week8: "W8",
    week9: "W9",
    week10: "W10",
    week11: "W11",
    week12: "W12",
    week13: "W13",
  },
  monthBands: [
    { month: "April", weeks: ["week1", "week2", "week3", "week4"] },
    { month: "May", weeks: ["week5", "week6", "week7", "week8", "week9"] },
    { month: "June", weeks: ["week10", "week11", "week12", "week13"] },
  ],
  rows: [
    { key: "group", label: "G1 2014", values: fillWeeks() },
    { key: "player-1", label: "Haidar Bin Abbas", values: fillWeeks() },
    { key: "player-2", label: "Hatem Al Salem", values: fillWeeks() },
    { key: "player-3", label: "Faris Al Zayed", values: fillWeeks() },
  ],
  keyMetrics: {
    totalPlayers: 4,
    groups: 1,
    sessionsPerWeekAvg: 3,
    weeksPerCycle: 12,
  },
});

const playerPerformanceMetrics: PlayerTestingPerformancePayload["metrics"] = [
  { key: "itSpeed5m", label: "IT speed 5m", unit: "s" },
  { key: "itSpeed30m", label: "IT speed 30m", unit: "s" },
  { key: "jumpCmj", label: "Jump power CMJ", unit: "cm" },
  { key: "jumpSsi", label: "Jump power SSI", unit: "cm" },
  { key: "aerobic30_15", label: "Aerobic 30:15", unit: "km/h" },
  { key: "bodyFatPercent", label: "Body fat", unit: "%" },
  { key: "leanMassKg", label: "Lean mass", unit: "kg" },
  { key: "repeatedSprintBest", label: "Repeated sprint best", unit: "s" },
  { key: "repeatedSprintWorst", label: "Repeated sprint worst", unit: "s" },
  { key: "fatigueIndexPercent", label: "Fatigue index", unit: "%" },
  { key: "gpsTotalDistanceKm", label: "GPS total distance", unit: "km" },
  { key: "hsrDistanceM", label: "HSR", unit: "m" },
  { key: "peakSpeedKmh", label: "Peak speed", unit: "km/h" },
  { key: "scoreTechnical", label: "Technical score", unit: "/10" },
  { key: "scorePhysical", label: "Physical score", unit: "/10" },
  { key: "scoreOverall", label: "Overall score", unit: "/10" },
];

const defaultMetricValues: PlayerTestingPerformancePayload["rows"][number]["values"] = {
  itSpeed5m: null,
  itSpeed30m: null,
  jumpCmj: null,
  jumpSsi: null,
  aerobic30_15: null,
  bodyFatPercent: null,
  leanMassKg: null,
  repeatedSprintBest: null,
  repeatedSprintWorst: null,
  fatigueIndexPercent: null,
  gpsTotalDistanceKm: null,
  hsrDistanceM: null,
  peakSpeedKmh: null,
  scoreTechnical: null,
  scorePhysical: null,
  scoreOverall: null,
};

export const createDefaultPlayerTestingPayload = (
  month: string,
  groupId: string,
  groupName: string,
  members: Array<{ id: string; name: string }>,
): PlayerTestingPerformancePayload => ({
  metadata: {
    month,
    season: "",
    coach: "",
    groupId,
    groupName,
    notes: "",
  },
  metrics: playerPerformanceMetrics,
  targets: {
    itSpeed5m: "<1.80",
    itSpeed30m: "<4.30",
    jumpCmj: ">45",
    aerobic30_15: ">21.5",
    bodyFatPercent: "<12%",
    fatigueIndexPercent: "<5%",
    gpsTotalDistanceKm: ">10.5",
    hsrDistanceM: ">900",
    peakSpeedKmh: ">30",
    scoreTechnical: "8+",
    scorePhysical: "8+",
    scoreOverall: "8+",
  },
  rows: members.map((member) => ({
    memberId: member.id,
    playerName: member.name,
    position: "",
    values: { ...defaultMetricValues },
  })),
});
