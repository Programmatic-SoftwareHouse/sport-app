import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { normalizeReportAuditUser } from "@/features/reports/report-audit";
import type {
  CreateReportInput,
  MacrocyclePeriodizationReport,
  MesocycleMonthlyPlanReport,
  PlayerTestingPerformanceReport,
  ReportRecord,
  ReportType,
  UpdateReportInput,
} from "@/types/reports";

type FirestoreTimestamp = Timestamp | { toDate?: () => Date } | string | Date | null | undefined;

const REPORTS_COLLECTION = "reports";

const toIsoDate = (value: FirestoreTimestamp) => {
  if (!value) return new Date(0).toISOString();
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object" && typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }
  return new Date(0).toISOString();
};

const normalizeReportRecord = (id: string, raw: Record<string, unknown>): ReportRecord => {
  const reportType: ReportType =
    raw.reportType === "macrocycle_periodization"
      ? "macrocycle_periodization"
      : raw.reportType === "player_testing_performance_tracking"
        ? "player_testing_performance_tracking"
        : "mesocycle_monthly_plan";
  if (reportType === "macrocycle_periodization") {
    const payload = raw.payload as MacrocyclePeriodizationReport["payload"] | undefined;
    return {
      id,
      clubId: String(raw.clubId ?? ""),
      reportType,
      title: String(raw.title ?? ""),
      createdBy: normalizeReportAuditUser(raw.createdBy ?? raw.createdByUserId ?? raw.createdById ?? raw.createdByName),
      updatedBy: normalizeReportAuditUser(raw.updatedBy ?? raw.updatedByUserId ?? raw.updatedById ?? raw.updatedByName),
      targetType: raw.targetType === "group" || raw.targetType === "member" ? raw.targetType : "club",
      targetId: String(raw.targetId ?? ""),
      targetName: String(raw.targetName ?? ""),
      createdAt: toIsoDate(raw.createdAt as FirestoreTimestamp),
      updatedAt: toIsoDate(raw.updatedAt as FirestoreTimestamp),
      payload:
        payload ??
        ({
          metadata: {
            month: "",
            cycleLabel: "",
            coach: "",
            groupName: "",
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
          rows: [],
          keyMetrics: {
            totalPlayers: 0,
            groups: 0,
            sessionsPerWeekAvg: 0,
            weeksPerCycle: 0,
          },
        } satisfies MacrocyclePeriodizationReport["payload"]),
    };
  }

  if (reportType === "player_testing_performance_tracking") {
    const payload = raw.payload as PlayerTestingPerformanceReport["payload"] | undefined;
    return {
      id,
      clubId: String(raw.clubId ?? ""),
      reportType,
      title: String(raw.title ?? ""),
      createdBy: normalizeReportAuditUser(raw.createdBy ?? raw.createdByUserId ?? raw.createdById ?? raw.createdByName),
      updatedBy: normalizeReportAuditUser(raw.updatedBy ?? raw.updatedByUserId ?? raw.updatedById ?? raw.updatedByName),
      targetType: raw.targetType === "group" || raw.targetType === "member" ? raw.targetType : "club",
      targetId: String(raw.targetId ?? ""),
      targetName: String(raw.targetName ?? ""),
      createdAt: toIsoDate(raw.createdAt as FirestoreTimestamp),
      updatedAt: toIsoDate(raw.updatedAt as FirestoreTimestamp),
      payload:
        payload ??
        ({
          metadata: {
            month: "",
            season: "",
            coach: "",
            groupId: "",
            groupName: "",
            notes: "",
          },
          metrics: [],
          targets: {},
          rows: [],
        } satisfies PlayerTestingPerformanceReport["payload"]),
    };
  }

  const payload = raw.payload as MesocycleMonthlyPlanReport["payload"] | undefined;
  return {
    id,
    clubId: String(raw.clubId ?? ""),
    reportType,
    title: String(raw.title ?? ""),
    createdBy: normalizeReportAuditUser(raw.createdBy ?? raw.createdByUserId ?? raw.createdById ?? raw.createdByName),
    updatedBy: normalizeReportAuditUser(raw.updatedBy ?? raw.updatedByUserId ?? raw.updatedById ?? raw.updatedByName),
    targetType: raw.targetType === "group" || raw.targetType === "member" ? raw.targetType : "club",
    targetId: String(raw.targetId ?? ""),
    targetName: String(raw.targetName ?? ""),
    createdAt: toIsoDate(raw.createdAt as FirestoreTimestamp),
    updatedAt: toIsoDate(raw.updatedAt as FirestoreTimestamp),
    payload:
      payload ??
      ({
        metadata: { month: "", phase: "", coach: "" },
        weeks: {
          week1: "Assessment",
          week2: "Foundation",
          week3: "Intensification",
          week4: "Reload",
          week5: "Optional",
        },
        sections: {
          physical: [],
          technical: [],
          tactical: [],
          testingData: [],
          wellness: [],
          coachNotes: "",
        },
      } satisfies MesocycleMonthlyPlanReport["payload"]),
  };
};

export const createReport = async (input: CreateReportInput) => {
  const docRef = await addDoc(collection(db, REPORTS_COLLECTION), {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
};

export const updateReport = async (reportId: string, input: UpdateReportInput) => {
  const docRef = doc(db, REPORTS_COLLECTION, reportId);
  await updateDoc(docRef, {
    title: input.title,
    updatedBy: input.updatedBy,
    payload: input.payload,
    updatedAt: serverTimestamp(),
  });
};

export const deleteReport = async (reportId: string) => {
  const docRef = doc(db, REPORTS_COLLECTION, reportId);
  await deleteDoc(docRef);
};

export const getReport = async (reportId: string) => {
  const docRef = doc(db, REPORTS_COLLECTION, reportId);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;

  return normalizeReportRecord(snapshot.id, snapshot.data() as Record<string, unknown>);
};

export const getClubReports = async (clubId: string): Promise<ReportRecord[]> => {
  const q = query(collection(db, REPORTS_COLLECTION), where("clubId", "==", clubId), orderBy("updatedAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => normalizeReportRecord(item.id, item.data() as Record<string, unknown>));
};
