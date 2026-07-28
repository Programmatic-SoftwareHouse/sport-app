import { z } from "zod";
import type {
  MacrocyclePeriodizationPayload,
  MesocycleMonthlyPlanPayload,
  PlayerTestingPerformancePayload,
  ReportTargetType,
  ReportType,
} from "@/types/reports";

export const reportCreateSchema = z.object({
  reportType: z.enum(
    ["mesocycle_monthly_plan", "macrocycle_periodization", "player_testing_performance_tracking"] satisfies [ReportType, ...ReportType[]],
  ),
  targetType: z.enum(["club", "group", "member"] satisfies [ReportTargetType, ...ReportTargetType[]]),
  targetId: z.string().min(1, "Target is required."),
  targetName: z.string().min(1, "Target name is required."),
  title: z.string().min(1, "Title is required."),
  month: z.string().min(1, "Month is required."),
});

export const validateMesocyclePayload = (payload: MesocycleMonthlyPlanPayload) => {
  const baseSchema = z.object({
    metadata: z.object({
      month: z.string().min(1, "Month is required."),
      phase: z.string(),
      coach: z.string(),
      groupName: z.string().optional(),
      notes: z.string().optional(),
    }),
    weeks: z.object({
      week1: z.string().min(1),
      week2: z.string().min(1),
      week3: z.string().min(1),
      week4: z.string().min(1),
      week5: z.string().min(1),
    }),
  });

  return baseSchema.safeParse(payload);
};

export const validateMacrocyclePayload = (payload: MacrocyclePeriodizationPayload) => {
  const weekKeySchema = z.enum([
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
  ]);

  const phaseSchema = z.enum(["ASS", "FOU", "INT", "PEA", "REL", "RST"]);

  const weekRecordSchema = z.record(weekKeySchema, phaseSchema);

  return z
    .object({
      metadata: z.object({
        month: z.string().min(1, "Month is required."),
        cycleLabel: z.string().min(1, "Cycle label is required."),
        coach: z.string(),
        groupName: z.string().optional(),
        notes: z.string().optional(),
      }),
      weeks: z.record(weekKeySchema, z.string().min(1)),
      monthBands: z
        .array(
          z.object({
            month: z.string().min(1),
            weeks: z.array(weekKeySchema).min(1),
          }),
        )
        .min(1),
      rows: z
        .array(
          z.object({
            key: z.string().min(1),
            label: z.string().min(1),
            values: weekRecordSchema,
          }),
        )
        .min(1),
      keyMetrics: z.object({
        totalPlayers: z.number().min(0),
        groups: z.number().min(0),
        sessionsPerWeekAvg: z.number().min(0),
        weeksPerCycle: z.number().min(0),
      }),
    })
    .safeParse(payload);
};

export const validatePlayerTestingPayload = (payload: PlayerTestingPerformancePayload) =>
  z
    .object({
      metadata: z.object({
        month: z.string().min(1, "Month is required."),
        season: z.string(),
        coach: z.string(),
        groupId: z.string().min(1, "Group is required."),
        groupName: z.string().min(1, "Group name is required."),
        notes: z.string().optional(),
      }),
      metrics: z
        .array(
          z.object({
            key: z.string().min(1),
            label: z.string().min(1),
            unit: z.string().min(1),
          }),
        )
        .min(1),
      targets: z.record(z.string(), z.string()).optional(),
      rows: z
        .array(
          z.object({
            memberId: z.string().min(1),
            playerName: z.string().min(1),
            position: z.string(),
            values: z.record(z.string(), z.number().nullable()),
          }),
        )
        .min(1, "Select at least one member."),
    })
    .safeParse(payload);
