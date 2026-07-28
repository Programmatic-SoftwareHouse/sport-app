import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock, MapPin, Pencil, Plus, Users, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import type { ClubResourceRecord, ReservationRecord } from "@/services/api/swagger-contract";
import { resourcesService } from "@/services/resources.service";

// ─── Date helpers ─────────────────────────────────────────────────────────────

const getWeekStart = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const addDays = (date: Date, days: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const toDayKey = (date: Date | string): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatTime = (utcString: string | null | undefined): string => {
  if (!utcString) return "—";
  const d = new Date(utcString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatWeekRange = (start: Date): string => {
  const end = addDays(start, 6);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`;
};

const toLocalInput = (utcString: string | null | undefined): string => {
  if (!utcString) return "";
  const d = new Date(utcString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const parseNullableInt = (value: string | undefined): number | null => {
  if (!value?.trim()) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) || parsed < 0 ? null : Math.floor(parsed);
};

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// ─── Form schemas ─────────────────────────────────────────────────────────────

const createFormSchema = z
  .object({
    resourceId: z.string().min(1, "Resource is required"),
    startsAtLocal: z.string().min(1, "Start time is required"),
    endsAtLocal: z.string().min(1, "End time is required"),
    attendeeCount: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    const start = new Date(values.startsAtLocal);
    const end = new Date(values.endsAtLocal);
    if (Number.isNaN(start.getTime()))
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["startsAtLocal"], message: "Invalid start time." });
    if (Number.isNaN(end.getTime()))
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAtLocal"], message: "Invalid end time." });
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start)
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAtLocal"], message: "End time must be after start time." });
  });

type CreateFormValues = z.infer<typeof createFormSchema>;

const rescheduleFormSchema = z
  .object({
    startsAtLocal: z.string().min(1, "Start time is required"),
    endsAtLocal: z.string().min(1, "End time is required"),
  })
  .superRefine((values, ctx) => {
    const start = new Date(values.startsAtLocal);
    const end = new Date(values.endsAtLocal);
    if (Number.isNaN(start.getTime()))
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["startsAtLocal"], message: "Invalid start time." });
    if (Number.isNaN(end.getTime()))
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAtLocal"], message: "Invalid end time." });
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start)
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endsAtLocal"], message: "End time must be after start time." });
  });

type RescheduleFormValues = z.infer<typeof rescheduleFormSchema>;

const defaultCreateValues: CreateFormValues = {
  resourceId: "",
  startsAtLocal: "",
  endsAtLocal: "",
  attendeeCount: "",
};

const defaultRescheduleValues: RescheduleFormValues = {
  startsAtLocal: "",
  endsAtLocal: "",
};

// ─── Status badge helper ──────────────────────────────────────────────────────

const getStatusBadge = (status: string | null | undefined) => {
  switch (status) {
    case "Confirmed":
      return <Badge variant="success">Confirmed</Badge>;
    case "Cancelled":
      return <Badge variant="danger">Cancelled</Badge>;
    default:
      return <Badge variant="warning">Pending</Badge>;
  }
};

// ─── Reservation card ─────────────────────────────────────────────────────────

const ReservationCard = ({
  reservation,
  resource,
  onView,
  onConfirm,
  onReschedule,
  onCancel,
}: {
  reservation: ReservationRecord;
  resource: ClubResourceRecord;
  onView: (r: ReservationRecord, res: ClubResourceRecord) => void;
  onConfirm: (r: ReservationRecord) => void;
  onReschedule: (r: ReservationRecord) => void;
  onCancel: (r: ReservationRecord) => void;
}) => {
  const isCancelled = reservation.status === "Cancelled";
  const isConfirmed = reservation.status === "Confirmed";

  const borderColor = resource.colorHex ?? (isConfirmed ? "#22c55e" : isCancelled ? "#ef4444" : "#f59e0b");
  const bgColor = isCancelled ? "#fef2f2" : isConfirmed ? "#f0fdf4" : "#fffbeb";
  const textColor = isCancelled ? "#b91c1c" : isConfirmed ? "#15803d" : "#92400e";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onView(reservation, resource)}
      onKeyDown={(e) => e.key === "Enter" && onView(reservation, resource)}
      className="group relative cursor-pointer rounded-md border-l-[3px] px-2 py-1.5 text-xs transition-colors hover:brightness-[0.97]"
      style={{ borderLeftColor: borderColor, backgroundColor: bgColor }}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="font-semibold leading-tight" style={{ color: textColor }}>
          {formatTime(reservation.startsAtUtc)}
          <br />
          <span className="font-normal opacity-80">{formatTime(reservation.endsAtUtc)}</span>
        </span>
        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          {!isConfirmed && !isCancelled && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onConfirm(reservation); }}
              className="rounded p-0.5 text-green-600 hover:bg-green-100"
              title="Confirm"
            >
              <CheckCircle2 className="h-3 w-3" />
            </button>
          )}
          {!isCancelled && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onReschedule(reservation); }}
              className="rounded p-0.5 text-blue-600 hover:bg-blue-100"
              title="Reschedule"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
          {!isCancelled && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onCancel(reservation); }}
              className="rounded p-0.5 text-red-600 hover:bg-red-100"
              title="Cancel reservation"
            >
              <XCircle className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
      {reservation.attendeeCount != null && (
        <div className="mt-0.5 truncate text-[10px] opacity-70">{reservation.attendeeCount} attendees</div>
      )}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export const ReservationsPage = () => {
  usePageTitle("Reservations");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState<{ reservation: ReservationRecord; resource: ClubResourceRecord } | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ReservationRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ReservationRecord | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<ReservationRecord | null>(null);

  const createForm = useForm<CreateFormValues>({
    resolver: zodResolver(createFormSchema),
    defaultValues: defaultCreateValues,
  });

  const rescheduleForm = useForm<RescheduleFormValues>({
    resolver: zodResolver(rescheduleFormSchema),
    defaultValues: defaultRescheduleValues,
  });

  const weekEnd = addDays(weekStart, 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const todayKey = toDayKey(new Date());

  // ── Resources ──

  const resourcesQuery = useQuery({
    queryKey: ["resources", selectedClubId, false],
    queryFn: () => resourcesService.getResources(selectedClubId!, false),
    enabled: Boolean(selectedClubId),
  });

  const resources: ClubResourceRecord[] = resourcesQuery.data?.data ?? [];

  const resourceOptions = useMemo(
    () => resources.map((r) => ({ value: r.id, label: r.name ?? r.id })),
    [resources],
  );

  // ── Parallel reservation queries per resource ──

  const reservationQueries = useQueries({
    queries: resources.map((resource) => ({
      queryKey: ["reservations", resource.id, weekStart.toISOString()],
      queryFn: () =>
        resourcesService.getReservations(resource.id, {
          startsAfterUtc: weekStart.toISOString(),
          endsBeforeUtc: weekEnd.toISOString(),
        }),
      enabled: Boolean(resource.id),
    })),
  });

  // Build resourceId -> dayKey -> reservations[] map
  const byResourceDay = useMemo(() => {
    const map = new Map<string, Map<string, ReservationRecord[]>>();
    resources.forEach((resource, idx) => {
      const dayMap = new Map<string, ReservationRecord[]>();
      const data = reservationQueries[idx]?.data?.data ?? [];
      data.forEach((res) => {
        if (res.startsAtUtc) {
          const key = toDayKey(res.startsAtUtc);
          dayMap.set(key, [...(dayMap.get(key) ?? []), res]);
        }
      });
      map.set(resource.id, dayMap);
    });
    return map;
  }, [resources, reservationQueries]);

  const isLoading = resourcesQuery.isLoading;

  // ── Mutations ──

  const createMutation = useMutation({
    mutationFn: (values: CreateFormValues) =>
      resourcesService.createReservation(values.resourceId, {
        startsAtUtc: new Date(values.startsAtLocal).toISOString(),
        endsAtUtc: new Date(values.endsAtLocal).toISOString(),
        attendeeCount: parseNullableInt(values.attendeeCount),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
      setIsCreateOpen(false);
      createForm.reset(defaultCreateValues);
      pushToast("Reservation created.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const confirmMutation = useMutation({
    mutationFn: (reservationId: string) =>
      resourcesService.confirmReservation(reservationId, { acceptFees: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
      setConfirmTarget(null);
      pushToast("Reservation confirmed.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const cancelMutation = useMutation({
    mutationFn: (reservationId: string) =>
      resourcesService.patchReservation(reservationId, { action: "Cancel" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
      setCancelTarget(null);
      pushToast("Reservation cancelled.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ reservationId, values }: { reservationId: string; values: RescheduleFormValues }) =>
      resourcesService.patchReservation(reservationId, {
        action: "ChangeTime",
        startsAtUtc: new Date(values.startsAtLocal).toISOString(),
        endsAtUtc: new Date(values.endsAtLocal).toISOString(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
      setRescheduleTarget(null);
      pushToast("Reservation rescheduled.", "success");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const openReschedule = (reservation: ReservationRecord) => {
    setRescheduleTarget(reservation);
    rescheduleForm.reset({
      startsAtLocal: toLocalInput(reservation.startsAtUtc),
      endsAtLocal: toLocalInput(reservation.endsAtUtc),
    });
  };

  const openCreateForCell = (resourceId: string, day: Date) => {
    const pad = (n: number) => n.toString().padStart(2, "0");
    const datePrefix = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    createForm.reset({
      resourceId,
      startsAtLocal: `${datePrefix}T09:00`,
      endsAtLocal: `${datePrefix}T10:00`,
      attendeeCount: "",
    });
    setIsCreateOpen(true);
  };

  // ── No club selected ──

  if (!selectedClubId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-tertiary)]">Reservations</h1>
          <p className="mt-1 text-sm text-[#7482a3]">Weekly calendar view of all resource reservations.</p>
        </div>
        <EmptyState icon={CalendarCheck} title="No club selected" description="Select a club to view reservations." />
      </div>
    );
  }

  // ── Render ──

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-tertiary)]">Reservations</h1>
          <p className="mt-0.5 text-sm text-[#7482a3]">Weekly calendar view of all resource reservations.</p>
        </div>
        <Button
          onClick={() => {
            createForm.reset(defaultCreateValues);
            setIsCreateOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Reservation
        </Button>
      </div>

      {/* Week navigation */}
      <div className="flex items-center gap-2 rounded-xl border border-[#dde3f0] bg-white px-4 py-2.5">
        <button
          type="button"
          onClick={() => setWeekStart((w) => addDays(w, -7))}
          className="rounded-lg p-1.5 text-[#8896b3] transition-colors hover:bg-[#eef3ff] hover:text-[var(--color-primary)]"
          aria-label="Previous week"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="flex-1 text-center text-sm font-semibold text-[#2d3a56]">
          {formatWeekRange(weekStart)}
        </span>
        <button
          type="button"
          onClick={() => setWeekStart((w) => addDays(w, 7))}
          className="rounded-lg p-1.5 text-[#8896b3] transition-colors hover:bg-[#eef3ff] hover:text-[var(--color-primary)]"
          aria-label="Next week"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setWeekStart(getWeekStart(new Date()))}
          className="rounded-lg border border-[#dde3f0] px-3 py-1 text-xs font-medium text-[var(--color-primary)] transition-colors hover:bg-[#eef3ff]"
        >
          Today
        </button>
      </div>

      {/* Calendar grid */}
      {isLoading ? (
        <PageLoader />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No resources configured"
          description="Add resources in the Resources page before managing reservations."
        />
      ) : (
        <div className="overflow-auto rounded-xl border border-[#dde3f0] bg-white">
          <table className="w-full border-collapse" style={{ minWidth: "860px" }}>
            <thead>
              <tr className="border-b border-[#eef1f8] bg-[#f7f9ff]">
                {/* Resource column header */}
                <th className="w-44 border-r border-[#eef1f8] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#7b8baa]">
                  Resources
                </th>
                {/* Day column headers */}
                {weekDays.map((day, i) => {
                  const key = toDayKey(day);
                  const isToday = key === todayKey;
                  return (
                    <th
                      key={key}
                      className="px-2 py-3 text-center text-xs font-semibold uppercase tracking-wide text-[#7b8baa]"
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span className={isToday ? "text-[var(--color-primary)]" : ""}>{DAY_NAMES[i]}</span>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold ${
                            isToday
                              ? "bg-[var(--color-primary)] text-white"
                              : "text-[#2d3a56]"
                          }`}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3fb]">
              {resources.map((resource) => {
                const dayMap = byResourceDay.get(resource.id) ?? new Map<string, ReservationRecord[]>();
                return (
                  <tr key={resource.id} className="transition-colors hover:bg-[#fafbff]">
                    {/* Resource name cell */}
                    <td className="border-r border-[#eef1f8] px-4 py-3 align-top">
                      <div className="flex items-start gap-2">
                        {resource.colorHex ? (
                          <span
                            className="mt-0.5 h-2.5 w-2.5 flex-shrink-0 rounded-full"
                            style={{ backgroundColor: resource.colorHex }}
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2d3a56]">
                            {resource.name ?? resource.id}
                          </p>
                          {resource.location && (
                            <p className="truncate text-[10px] text-[#8896b3]">{resource.location}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    {/* Day cells */}
                    {weekDays.map((day) => {
                      const key = toDayKey(day);
                      const isToday = key === todayKey;
                      const cellReservations = dayMap.get(key) ?? [];
                      return (
                        <td
                          key={key}
                          className={`group/cell px-1.5 py-1.5 align-top ${isToday ? "bg-[var(--color-primary)]/[0.03]" : ""}`}
                          style={{ minWidth: "110px" }}
                        >
                          <div className="flex flex-col gap-1">
                            {cellReservations.map((reservation) => (
                              <ReservationCard
                                key={reservation.id}
                                reservation={reservation}
                                resource={resource}
                                onView={(r, res) => setViewTarget({ reservation: r, resource: res })}
                                onConfirm={setConfirmTarget}
                                onReschedule={openReschedule}
                                onCancel={setCancelTarget}
                              />
                            ))}
                            <button
                              type="button"
                              onClick={() => openCreateForCell(resource.id, day)}
                              className="flex w-full items-center justify-center rounded-md border border-dashed border-transparent py-1 text-[#c5cce0] opacity-0 transition-all hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] group-hover/cell:opacity-100"
                              title={`Add reservation for ${resource.name ?? resource.id} on ${day.toLocaleDateString()}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail View Modal */}
      {viewTarget && (() => {
        const { reservation, resource } = viewTarget;
        const isCancelled = reservation.status === "Cancelled";
        const isConfirmed = reservation.status === "Confirmed";
        const borderColor = resource.colorHex ?? (isConfirmed ? "#22c55e" : isCancelled ? "#ef4444" : "#f59e0b");

        const start = reservation.startsAtUtc ? new Date(reservation.startsAtUtc) : null;
        const end = reservation.endsAtUtc ? new Date(reservation.endsAtUtc) : null;
        const durationMin = start && end ? Math.round((end.getTime() - start.getTime()) / 60000) : null;
        const formatFull = (d: Date) =>
          d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) +
          " · " +
          d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        return (
          <Modal isOpen onClose={() => setViewTarget(null)} title="Reservation Details">
            <div className="space-y-4">
              {/* Resource header */}
              <div
                className="flex items-center gap-3 rounded-lg border-l-4 bg-[#f7f9ff] px-4 py-3"
                style={{ borderLeftColor: borderColor }}
              >
                {resource.colorHex && (
                  <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ backgroundColor: resource.colorHex }} />
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#2d3a56]">{resource.name ?? resource.id}</p>
                  {resource.location && (
                    <p className="flex items-center gap-1 truncate text-xs text-[#8896b3]">
                      <MapPin className="h-3 w-3" />
                      {resource.location}
                    </p>
                  )}
                </div>
                <div className="ml-auto flex-shrink-0">{getStatusBadge(reservation.status)}</div>
              </div>

              {/* Time details */}
              <div className="space-y-2 rounded-lg border border-[#eef1f8] bg-white px-4 py-3">
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#8896b3]" />
                  <div className="flex-1 text-sm">
                    <p className="text-[#2d3a56]">
                      <span className="font-medium">Start:</span>{" "}
                      {start ? formatFull(start) : "—"}
                    </p>
                    <p className="mt-1 text-[#2d3a56]">
                      <span className="font-medium">End:</span>{" "}
                      {end ? formatFull(end) : "—"}
                    </p>
                    {durationMin !== null && (
                      <p className="mt-1 text-xs text-[#8896b3]">
                        Duration: {durationMin >= 60
                          ? `${Math.floor(durationMin / 60)}h ${durationMin % 60 > 0 ? `${durationMin % 60}m` : ""}`.trim()
                          : `${durationMin}m`}
                      </p>
                    )}
                  </div>
                </div>
                {reservation.attendeeCount != null && (
                  <div className="flex items-center gap-3 border-t border-[#eef1f8] pt-2">
                    <Users className="h-4 w-4 flex-shrink-0 text-[#8896b3]" />
                    <span className="text-sm text-[#2d3a56]">
                      <span className="font-medium">{reservation.attendeeCount}</span> attendee{reservation.attendeeCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              {!isCancelled && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {!isConfirmed && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setViewTarget(null);
                        setConfirmTarget(reservation);
                      }}
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4 text-green-600" />
                      Confirm
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setViewTarget(null);
                      openReschedule(reservation);
                    }}
                  >
                    <Pencil className="mr-1.5 h-4 w-4 text-blue-600" />
                    Reschedule
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setViewTarget(null);
                      setCancelTarget(reservation);
                    }}
                  >
                    <XCircle className="mr-1.5 h-4 w-4 text-red-500" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </Modal>
        );
      })()}

      {/* New Reservation Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="New Reservation">
        <form
          onSubmit={createForm.handleSubmit((values) => createMutation.mutate(values))}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Resource *</label>
            <Select
              options={resourceOptions}
              value={createForm.watch("resourceId")}
              onChange={(v) => createForm.setValue("resourceId", v)}
              placeholder="Select resource..."
            />
            {createForm.formState.errors.resourceId && (
              <p className="mt-1 text-xs text-red-500">{createForm.formState.errors.resourceId.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Start Time *</label>
            <Input {...createForm.register("startsAtLocal")} type="datetime-local" />
            {createForm.formState.errors.startsAtLocal && (
              <p className="mt-1 text-xs text-red-500">{createForm.formState.errors.startsAtLocal.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">End Time *</label>
            <Input {...createForm.register("endsAtLocal")} type="datetime-local" />
            {createForm.formState.errors.endsAtLocal && (
              <p className="mt-1 text-xs text-red-500">{createForm.formState.errors.endsAtLocal.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">Attendee Count</label>
            <Input {...createForm.register("attendeeCount")} type="number" min="0" placeholder="Optional" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal isOpen={Boolean(rescheduleTarget)} onClose={() => setRescheduleTarget(null)} title="Reschedule Reservation">
        <form
          onSubmit={rescheduleForm.handleSubmit((values) => {
            if (!rescheduleTarget) return;
            rescheduleMutation.mutate({ reservationId: rescheduleTarget.id, values });
          })}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">New Start Time *</label>
            <Input {...rescheduleForm.register("startsAtLocal")} type="datetime-local" />
            {rescheduleForm.formState.errors.startsAtLocal && (
              <p className="mt-1 text-xs text-red-500">{rescheduleForm.formState.errors.startsAtLocal.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[#2d3a56]">New End Time *</label>
            <Input {...rescheduleForm.register("endsAtLocal")} type="datetime-local" />
            {rescheduleForm.formState.errors.endsAtLocal && (
              <p className="mt-1 text-xs text-red-500">{rescheduleForm.formState.errors.endsAtLocal.message}</p>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={rescheduleMutation.isPending}>
              {rescheduleMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title="Confirm Reservation"
        message="Confirm this reservation? The associated fees will be accepted."
        confirmText={confirmMutation.isPending ? "Confirming..." : "Confirm"}
        cancelText="Cancel"
        onConfirm={() => confirmTarget && confirmMutation.mutate(confirmTarget.id)}
        onCancel={() => setConfirmTarget(null)}
      />

      {/* Cancel Dialog */}
      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Reservation"
        message="Are you sure you want to cancel this reservation?"
        confirmText={cancelMutation.isPending ? "Cancelling..." : "Cancel Reservation"}
        cancelText="Keep"
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};
