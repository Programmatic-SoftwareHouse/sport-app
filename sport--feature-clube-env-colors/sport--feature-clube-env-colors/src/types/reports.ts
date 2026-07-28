export type ReportType = "mesocycle_monthly_plan" | "macrocycle_periodization" | "player_testing_performance_tracking";

export type ReportTargetType = "club" | "group" | "member";

export type WeekKey = "week1" | "week2" | "week3" | "week4" | "week5";
export type MacrocycleWeekKey =
  | "week1"
  | "week2"
  | "week3"
  | "week4"
  | "week5"
  | "week6"
  | "week7"
  | "week8"
  | "week9"
  | "week10"
  | "week11"
  | "week12"
  | "week13";

export type WeeklyValue = string | number | boolean | null;

export type ReportTarget = {
  targetType: ReportTargetType;
  targetId: string;
  targetName: string;
};

export type ReportAuditUser = {
  id: string;
  name: string;
};

export type ReportBase = ReportTarget & {
  id: string;
  clubId: string;
  reportType: ReportType;
  title: string;
  createdAt: string;
  updatedAt: string;
  createdBy: ReportAuditUser;
  updatedBy: ReportAuditUser;
};

export type MesocycleRowInputKind = "number" | "text" | "boolean";

export type MesocycleRow = {
  key: string;
  label: string;
  metricNote: string;
  inputKind: MesocycleRowInputKind;
  values: Record<WeekKey, WeeklyValue>;
};

export type MesocycleSectionKey = "physical" | "technical" | "tactical" | "testingData" | "wellness";

export type MesocycleSection = {
  key: MesocycleSectionKey;
  label: string;
  rows: MesocycleRow[];
};

export type MesocycleMonthlyPlanPayload = {
  metadata: {
    month: string;
    phase: string;
    coach: string;
    groupName?: string;
    notes?: string;
  };
  weeks: Record<WeekKey, string>;
  sections: {
    physical: MesocycleRow[];
    technical: MesocycleRow[];
    tactical: MesocycleRow[];
    testingData: MesocycleRow[];
    wellness: MesocycleRow[];
    coachNotes: string;
  };
};

export type MesocycleMonthlyPlanReport = ReportBase & {
  reportType: "mesocycle_monthly_plan";
  payload: MesocycleMonthlyPlanPayload;
};

export type MacrocyclePhaseCode = "ASS" | "FOU" | "INT" | "PEA" | "REL" | "RST";

export type MacrocyclePeriodizationRow = {
  key: string;
  label: string;
  values: Record<MacrocycleWeekKey, MacrocyclePhaseCode>;
};

export type MacrocyclePeriodizationPayload = {
  metadata: {
    month: string;
    cycleLabel: string;
    coach: string;
    groupName?: string;
    notes?: string;
  };
  weeks: Record<MacrocycleWeekKey, string>;
  monthBands: Array<{
    month: string;
    weeks: MacrocycleWeekKey[];
  }>;
  rows: MacrocyclePeriodizationRow[];
  keyMetrics: {
    totalPlayers: number;
    groups: number;
    sessionsPerWeekAvg: number;
    weeksPerCycle: number;
  };
};

export type MacrocyclePeriodizationReport = ReportBase & {
  reportType: "macrocycle_periodization";
  payload: MacrocyclePeriodizationPayload;
};

export type PlayerPerformanceMetricKey =
  | "itSpeed5m"
  | "itSpeed30m"
  | "jumpCmj"
  | "jumpSsi"
  | "aerobic30_15"
  | "bodyFatPercent"
  | "leanMassKg"
  | "repeatedSprintBest"
  | "repeatedSprintWorst"
  | "fatigueIndexPercent"
  | "gpsTotalDistanceKm"
  | "hsrDistanceM"
  | "peakSpeedKmh"
  | "scoreTechnical"
  | "scorePhysical"
  | "scoreOverall";

export type PlayerPerformanceMetric = {
  key: PlayerPerformanceMetricKey;
  label: string;
  unit: string;
};

export type PlayerPerformanceRow = {
  memberId: string;
  playerName: string;
  position: string;
  values: Record<PlayerPerformanceMetricKey, number | null>;
};

export type PlayerTestingPerformancePayload = {
  metadata: {
    month: string;
    season: string;
    coach: string;
    groupId: string;
    groupName: string;
    notes?: string;
  };
  metrics: PlayerPerformanceMetric[];
  targets: Partial<Record<PlayerPerformanceMetricKey, string>>;
  rows: PlayerPerformanceRow[];
};

export type PlayerTestingPerformanceReport = ReportBase & {
  reportType: "player_testing_performance_tracking";
  payload: PlayerTestingPerformancePayload;
};

export type ReportRecord = MesocycleMonthlyPlanReport | MacrocyclePeriodizationReport | PlayerTestingPerformanceReport;

export type CreateReportInput = Omit<ReportBase, "id" | "createdAt" | "updatedAt"> & {
  payload: MesocycleMonthlyPlanPayload | MacrocyclePeriodizationPayload | PlayerTestingPerformancePayload;
};

export type UpdateReportInput = {
  title: string;
  updatedBy: ReportAuditUser;
  payload: MesocycleMonthlyPlanPayload | MacrocyclePeriodizationPayload | PlayerTestingPerformancePayload;
};
