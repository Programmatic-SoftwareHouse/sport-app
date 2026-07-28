import type { MesocycleMonthlyPlanPayload, MesocycleRow, WeekKey } from "@/types/reports";

const ALL_WEEK_KEYS: WeekKey[] = ["week1", "week2", "week3", "week4", "week5"];

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
};

const toBool = (v: unknown): boolean => Boolean(v);

const rowByKey = (rows: MesocycleRow[], key: string): MesocycleRow | undefined =>
  rows.find((r) => r.key === key);

const getVal = (rows: MesocycleRow[], key: string, week: WeekKey): number | null =>
  toNum(rowByKey(rows, key)?.values[week]);

/**
 * Returns the active week keys for a given payload.
 * Weeks 1–4 are always included. Week 5 is included only if any numeric/boolean
 * section has a non-null, non-false value for that week.
 */
export const getActiveWeeks = (payload: MesocycleMonthlyPlanPayload): WeekKey[] => {
  const allRows = [
    ...payload.sections.physical,
    ...payload.sections.technical,
    ...payload.sections.tactical,
    ...payload.sections.wellness,
    ...payload.sections.testingData,
  ];
  return ALL_WEEK_KEYS.filter((wk) => {
    if (wk !== "week5") return true;
    return allRows.some((row) => {
      const v = row.values[wk];
      return v !== null && v !== false && v !== "";
    });
  });
};

export type WeeklyLabel = { key: WeekKey; label: string };

export const getWeeklyLabels = (payload: MesocycleMonthlyPlanPayload): WeeklyLabel[] => {
  const active = getActiveWeeks(payload);
  return active.map((key) => ({ key, label: payload.weeks[key] }));
};

// ─── Load Chart ──────────────────────────────────────────────────────────────

export type LoadDataPoint = {
  week: string;
  volume: number | null;
  intensity: number | null;
};

export const getLoadChartData = (payload: MesocycleMonthlyPlanPayload): LoadDataPoint[] => {
  const labels = getWeeklyLabels(payload);
  const physical = payload.sections.physical;
  return labels.map(({ key, label }) => ({
    week: label,
    volume: getVal(physical, "totalVolumeMinutes", key),
    intensity: getVal(physical, "highIntensityPercent", key),
  }));
};

// ─── Physical Chart ───────────────────────────────────────────────────────────

export type PhysicalDataPoint = {
  week: string;
  aerobic: number | null;
  strength: number | null;
  saq: number | null;
  recovery: number | null;
};

export const getPhysicalChartData = (payload: MesocycleMonthlyPlanPayload): PhysicalDataPoint[] => {
  const labels = getWeeklyLabels(payload);
  const physical = payload.sections.physical;
  return labels.map(({ key, label }) => ({
    week: label,
    aerobic: getVal(physical, "aerobicBaseSessions", key),
    strength: getVal(physical, "strengthGymSessions", key),
    saq: getVal(physical, "saqSpeedSessions", key),
    recovery: getVal(physical, "recoverySessions", key),
  }));
};

// ─── Technical Chart ──────────────────────────────────────────────────────────

export type TechnicalDataPoint = {
  week: string;
  ballWork: number | null;
  drills: number | null;
  setPieces: number | null;
  video: number | null;
};

export const getTechnicalChartData = (payload: MesocycleMonthlyPlanPayload): TechnicalDataPoint[] => {
  const labels = getWeeklyLabels(payload);
  const technical = payload.sections.technical;
  return labels.map(({ key, label }) => ({
    week: label,
    ballWork: getVal(technical, "ballWorkMinutes", key),
    drills: getVal(technical, "oneVOneTwoVTwoDrills", key),
    setPieces: getVal(technical, "setPieces", key),
    video: getVal(technical, "videoAnalysis", key),
  }));
};

// ─── Tactical Chart ───────────────────────────────────────────────────────────

export type TacticalDataPoint = {
  week: string;
  positional: number | null;
  scenarios: number | null;
  scrimmage: number | null;
};

export const getTacticalChartData = (payload: MesocycleMonthlyPlanPayload): TacticalDataPoint[] => {
  const labels = getWeeklyLabels(payload);
  const tactical = payload.sections.tactical;
  return labels.map(({ key, label }) => ({
    week: label,
    positional: getVal(tactical, "positionalPlay", key),
    scenarios: getVal(tactical, "gameScenarios", key),
    scrimmage: getVal(tactical, "matchScrimmage", key),
  }));
};

// ─── Wellness Chart ───────────────────────────────────────────────────────────

export type WellnessDataPoint = {
  week: string;
  rpe: number | null;
  iceBath: number | null;
};

export const getWellnessChartData = (payload: MesocycleMonthlyPlanPayload): WellnessDataPoint[] => {
  const labels = getWeeklyLabels(payload);
  const wellness = payload.sections.wellness;
  return labels.map(({ key, label }) => ({
    week: label,
    rpe: getVal(wellness, "rpeTarget", key),
    iceBath: getVal(wellness, "iceBathRecovery", key),
  }));
};

// ─── Testing Summary ──────────────────────────────────────────────────────────

export type TestingRowSummary = {
  key: string;
  label: string;
  weeks: Partial<Record<WeekKey, boolean>>;
};

export const getTestingSummaryData = (
  payload: MesocycleMonthlyPlanPayload,
): { rows: TestingRowSummary[]; activeWeeks: WeeklyLabel[] } => {
  const activeWeeks = getWeeklyLabels(payload);
  const rows: TestingRowSummary[] = payload.sections.testingData.map((row) => ({
    key: row.key,
    label: row.label,
    weeks: Object.fromEntries(activeWeeks.map(({ key }) => [key, toBool(row.values[key])])),
  }));
  return { rows, activeWeeks };
};

// ─── KPIs ─────────────────────────────────────────────────────────────────────

export type MesocycleKpis = {
  avgTotalVolume: number | null;
  avgHighIntensity: number | null;
  totalAerobicSessions: number | null;
  totalStrengthSessions: number | null;
  totalRecoverySessions: number | null;
};

export const calculateMesocycleKpis = (payload: MesocycleMonthlyPlanPayload): MesocycleKpis => {
  const activeWeeks = getActiveWeeks(payload);
  const physical = payload.sections.physical;

  const pick = (key: string) =>
    activeWeeks.map((wk) => getVal(physical, key, wk)).filter((v): v is number => v !== null);

  const avg = (arr: number[]): number | null =>
    arr.length === 0 ? null : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
  const sum = (arr: number[]): number | null =>
    arr.length === 0 ? null : arr.reduce((a, b) => a + b, 0);

  return {
    avgTotalVolume: avg(pick("totalVolumeMinutes")),
    avgHighIntensity: avg(pick("highIntensityPercent")),
    totalAerobicSessions: sum(pick("aerobicBaseSessions")),
    totalStrengthSessions: sum(pick("strengthGymSessions")),
    totalRecoverySessions: sum(pick("recoverySessions")),
  };
};
