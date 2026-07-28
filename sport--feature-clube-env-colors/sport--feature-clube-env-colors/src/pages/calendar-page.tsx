import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, ChevronLeft, ChevronRight, MoreVertical, Pencil, Plus, Settings, Shield, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { cn } from "@/lib/cn";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type {
  CalendarEventCreateRequest,
  CalendarEventRecord,
  CalendarEventType,
  CalendarEventUpdateRequest,
  CalendarOwnerType,
  CalendarScheduleTemplateCreateRequest,
  CalendarScheduleTemplatePublishRequest,
  CalendarScheduleTemplateRecord,
  CalendarScheduleTemplateUpdateRequest,
  ClubCalendarUpdateRequest,
  ResourceBookingPreviewRequest,
} from "@/services/api/swagger-contract";
import { calendarService } from "@/services/calendar.service";
import { usePageTitle } from "@/hooks/use-page-title";

const eventTypeOptions: { value: CalendarEventType; label: string }[] = [
  { value: "Game", label: "Game" },
  { value: "Practice", label: "Practice" },
  { value: "Meeting", label: "Meeting" },
  { value: "Camp", label: "Camp" },
  { value: "Cup", label: "Cup" },
  { value: "Other", label: "Other" },
];

const ownerTypeOptions: { value: CalendarOwnerType; label: string }[] = [
  { value: "Club", label: "Club" },
  { value: "Sport", label: "Sport" },
  { value: "Group", label: "Group" },
  { value: "User", label: "User" },
];

const calendarSettingsSchema = z.object({
  name: z.string().trim().min(2, "Calendar name is required").max(120, "Too long"),
  description: z.string().trim().max(500, "Too long").optional(),
  timezone: z.string().trim().min(2, "Timezone is required").max(120, "Too long"),
});

const eventCreateSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(150, "Too long"),
  description: z.string().trim().max(500, "Too long").optional(),
  category: z.string().trim().min(1, "Category is required").max(80, "Too long"),
  eventType: z.enum(["Game", "Practice", "Meeting", "Camp", "Cup", "Other"]),
  ownerType: z.enum(["Club", "Sport", "Group", "User"]),
  ownerId: z.string().trim().optional(),
  startsAtUtc: z.string().min(1, "Start date/time is required"),
  endsAtUtc: z.string().min(1, "End date/time is required"),
  location: z.string().trim().max(150, "Too long").optional(),
  resourceId: z.string().trim().optional(),
});

const eventUpdateSchema = eventCreateSchema.extend({
  removeResource: z.boolean(),
});

const templateCreateSchema = z.object({
  sportId: z.string().trim().min(1, "Sport ID is required"),
  name: z.string().trim().min(2, "Template name is required").max(120, "Too long"),
  description: z.string().trim().max(500, "Too long").optional(),
  isActive: z.boolean(),
});

const templateUpdateSchema = z.object({
  name: z.string().trim().min(2, "Template name is required").max(120, "Too long"),
  description: z.string().trim().max(500, "Too long").optional(),
  isActive: z.boolean(),
});

const templatePublishSchema = z.object({
  startsAtUtc: z.string().min(1, "Start date/time is required"),
  endsAtUtc: z.string().min(1, "End date/time is required"),
});

const bookingValidationSchema = z.object({
  resourceId: z.string().trim().min(1, "Resource ID is required"),
  startsAtUtc: z.string().min(1, "Start date/time is required"),
  endsAtUtc: z.string().min(1, "End date/time is required"),
  currentEventId: z.string().trim().optional(),
});

const toDatetimeLocalInput = (value?: string | null) => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = parsed.getUTCFullYear();
  const month = pad(parsed.getUTCMonth() + 1);
  const day = pad(parsed.getUTCDate());
  const hours = pad(parsed.getUTCHours());
  const minutes = pad(parsed.getUTCMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const fromDatetimeLocalInput = (value: string) => {
  if (!value) return "";
  return new Date(value).toISOString();
};

const displayDateTime = (value?: string | null) => {
  if (!value) return "Unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Unknown";
  return parsed.toLocaleString();
};

type SettingsFormValues = z.infer<typeof calendarSettingsSchema>;
type EventCreateFormValues = z.infer<typeof eventCreateSchema>;
type EventUpdateFormValues = z.infer<typeof eventUpdateSchema>;
type TemplateCreateFormValues = z.infer<typeof templateCreateSchema>;
type TemplateUpdateFormValues = z.infer<typeof templateUpdateSchema>;
type TemplatePublishFormValues = z.infer<typeof templatePublishSchema>;
type BookingValidationFormValues = z.infer<typeof bookingValidationSchema>;

// ─── Calendar view types & constants ─────────────────────────────────────────

type CalendarViewMode = "day" | "week" | "month" | "year";

const EVENT_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Game: { bg: "#fee2e2", text: "#b91c1c", dot: "#ef4444" },
  Practice: { bg: "#dbeafe", text: "#1d4ed8", dot: "#3b82f6" },
  Meeting: { bg: "#ede9fe", text: "#6d28d9", dot: "#8b5cf6" },
  Camp: { bg: "#dcfce7", text: "#15803d", dot: "#22c55e" },
  Cup: { bg: "#ffedd5", text: "#c2410c", dot: "#f97316" },
  Other: { bg: "#f3f4f6", text: "#4b5563", dot: "#9ca3af" },
};

const getEventColor = (eventType?: string | null) =>
  EVENT_COLORS[eventType ?? ""] ?? EVENT_COLORS.Other;

const calIsSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const calGetEventsForDay = (events: CalendarEventRecord[], date: Date) =>
  events.filter((e) => e.startsAtUtc && calIsSameDay(new Date(e.startsAtUtc), date));

const calGetDaysInMonth = (year: number, month: number) =>
  new Date(year, month + 1, 0).getDate();

const calFormatHour = (h: number) =>
  h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`;

const CAL_WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CAL_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const CAL_HOURS = Array.from({ length: 24 }, (_, i) => i);

// ─── Month View ───────────────────────────────────────────────────────────────

type MonthViewProps = {
  events: CalendarEventRecord[];
  currentDate: Date;
  today: Date;
  onEventClick: (event: CalendarEventRecord) => void;
};

const MonthView = ({ events, currentDate, today, onEventClick }: MonthViewProps) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = calGetDaysInMonth(year, month);
  const daysInPrevMonth = calGetDaysInMonth(year, month - 1);

  const cells: { date: Date; isCurrentMonth: boolean }[] = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, daysInPrevMonth - i), isCurrentMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), isCurrentMonth: true });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    cells.push({ date: new Date(year, month + 1, d), isCurrentMonth: false });
  }

  return (
    <div>
      <div className="grid grid-cols-7 border-b border-[#e5eaf4]">
        {CAL_WEEK_DAYS.map((d) => (
          <div key={d} className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#8b99b6]">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map(({ date, isCurrentMonth }, idx) => {
          const dayEvents = calGetEventsForDay(events, date);
          const isToday = calIsSameDay(date, today);
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
          return (
            <div
              key={idx}
              className={cn(
                "min-h-[110px] border-b border-r border-[#eef1f8] p-1.5",
                idx % 7 === 0 && "border-l",
                !isCurrentMonth && "bg-[#fafbff]",
                isWeekend && isCurrentMonth && "bg-[#fcfcfe]",
              )}
            >
              <div
                className={cn(
                  "mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                  isToday
                    ? "bg-[var(--color-primary)] text-white"
                    : isCurrentMonth
                      ? "text-[var(--color-tertiary)]"
                      : "text-[#c1c9d9]",
                )}
              >
                {date.getDate()}
              </div>
              <div className="space-y-0.5">
                {dayEvents.slice(0, 3).map((event) => {
                  const colors = getEventColor(event.eventType);
                  return (
                    <button
                      key={event.id}
                      onClick={() => onEventClick(event)}
                      className="w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium transition-opacity hover:opacity-75"
                      style={{ backgroundColor: colors.bg, color: colors.text }}
                    >
                      {event.title ?? "Untitled"}
                    </button>
                  );
                })}
                {dayEvents.length > 3 && (
                  <p className="px-1 text-[10px] font-medium text-[#8b99b6]">
                    +{dayEvents.length - 3} more
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Week View ────────────────────────────────────────────────────────────────

type WeekViewProps = {
  events: CalendarEventRecord[];
  currentDate: Date;
  today: Date;
  onEventClick: (event: CalendarEventRecord) => void;
};

const WeekView = ({ events, currentDate, today, onEventClick }: WeekViewProps) => {
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-[#e5eaf4] bg-white">
        <div />
        {weekDays.map((day, i) => {
          const isToday = calIsSameDay(day, today);
          return (
            <div key={i} className="border-l border-[#eef1f8] py-2 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8b99b6]">
                {CAL_WEEK_DAYS[i]}
              </div>
              <div
                className={cn(
                  "mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold",
                  isToday ? "bg-[var(--color-primary)] text-white" : "text-[var(--color-tertiary)]",
                )}
              >
                {day.getDate()}
              </div>
            </div>
          );
        })}
      </div>
      <div className="max-h-[520px] overflow-y-auto">
        {CAL_HOURS.map((hour) => (
          <div key={hour} className="grid grid-cols-[56px_repeat(7,1fr)]">
            <div className="border-b border-[#eef1f8] pr-2 pt-0.5 text-right text-[10px] leading-none text-[#aab3c8]">
              {calFormatHour(hour)}
            </div>
            {weekDays.map((day, dayIdx) => {
              const hourEvents = calGetEventsForDay(events, day).filter(
                (e) => e.startsAtUtc && new Date(e.startsAtUtc).getHours() === hour,
              );
              return (
                <div key={dayIdx} className="min-h-[44px] border-b border-l border-[#eef1f8] p-0.5">
                  {hourEvents.map((event) => {
                    const colors = getEventColor(event.eventType);
                    return (
                      <button
                        key={event.id}
                        onClick={() => onEventClick(event)}
                        className="mb-0.5 w-full truncate rounded px-1 py-0.5 text-left text-[10px] font-medium hover:opacity-75"
                        style={{ backgroundColor: colors.bg, color: colors.text }}
                      >
                        {event.title ?? "Untitled"}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Day View ─────────────────────────────────────────────────────────────────

type DayViewProps = {
  events: CalendarEventRecord[];
  currentDate: Date;
  onEventClick: (event: CalendarEventRecord) => void;
};

const DayView = ({ events, currentDate, onEventClick }: DayViewProps) => {
  const dayEvents = calGetEventsForDay(events, currentDate);

  return (
    <div className="max-h-[560px] overflow-y-auto">
      {CAL_HOURS.map((hour) => {
        const hourEvents = dayEvents.filter(
          (e) => e.startsAtUtc && new Date(e.startsAtUtc).getHours() === hour,
        );
        return (
          <div key={hour} className="grid grid-cols-[72px_1fr]">
            <div className="border-b border-[#eef1f8] pr-3 pt-1 text-right text-xs text-[#aab3c8]">
              {calFormatHour(hour)}
            </div>
            <div className="min-h-[56px] border-b border-l border-[#eef1f8] p-1.5">
              {hourEvents.map((event) => {
                const colors = getEventColor(event.eventType);
                const startTime = event.startsAtUtc
                  ? new Date(event.startsAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "";
                const endTime = event.endsAtUtc
                  ? new Date(event.endsAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "";
                return (
                  <button
                    key={event.id}
                    onClick={() => onEventClick(event)}
                    className="mb-1.5 w-full rounded-lg px-3 py-2 text-left transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: colors.bg,
                      color: colors.text,
                      borderLeft: `3px solid ${colors.dot}`,
                    }}
                  >
                    <p className="text-xs font-semibold">{event.title ?? "Untitled"}</p>
                    {(startTime || endTime) && (
                      <p className="mt-0.5 text-[10px] opacity-75">
                        {startTime}{endTime ? ` – ${endTime}` : ""}
                      </p>
                    )}
                    {event.location && (
                      <p className="mt-0.5 text-[10px] opacity-60">{event.location}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── Year View ────────────────────────────────────────────────────────────────

type YearViewProps = {
  events: CalendarEventRecord[];
  currentDate: Date;
  today: Date;
  onMonthClick: (monthIdx: number) => void;
};

const YearView = ({ events, currentDate, today, onMonthClick }: YearViewProps) => {
  const year = currentDate.getFullYear();
  const miniDays = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4">
      {CAL_MONTH_NAMES.map((monthName, monthIdx) => {
        const firstDay = new Date(year, monthIdx, 1).getDay();
        const daysInMonth = calGetDaysInMonth(year, monthIdx);
        const cells: (number | null)[] = Array(firstDay).fill(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);
        while (cells.length % 7 !== 0) cells.push(null);

        const isCurrentMonth =
          today.getFullYear() === year && today.getMonth() === monthIdx;

        return (
          <button
            key={monthIdx}
            onClick={() => onMonthClick(monthIdx)}
            className={cn(
              "rounded-xl border p-3 text-left transition-all hover:shadow-md",
              isCurrentMonth
                ? "border-[var(--color-primary)] bg-[#f0f5ff]"
                : "border-[#e5eaf4] bg-white hover:border-[var(--color-primary)]",
            )}
          >
            <p className="mb-2 text-xs font-bold text-[var(--color-tertiary)]">{monthName}</p>
            <div className="grid grid-cols-7 gap-px">
              {miniDays.map((d, i) => (
                <div key={i} className="text-center text-[8px] font-semibold text-[#aab3c8]">
                  {d}
                </div>
              ))}
              {cells.map((day, i) => {
                if (!day) return <div key={i} />;
                const date = new Date(year, monthIdx, day);
                const hasEvent = events.some(
                  (e) => e.startsAtUtc && calIsSameDay(new Date(e.startsAtUtc), date),
                );
                const isToday = calIsSameDay(date, today);
                return (
                  <div
                    key={i}
                    className={cn(
                      "flex h-[14px] w-[14px] items-center justify-center rounded-full text-[8px]",
                      isToday && "bg-[var(--color-primary)] font-bold text-white",
                      !isToday && hasEvent && "bg-[#dbeafe] font-semibold text-[#1d4ed8]",
                      !isToday && !hasEvent && "text-[#9ca3af]",
                    )}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </button>
        );
      })}
    </div>
  );
};

// ─── Calendar Grid View ───────────────────────────────────────────────────────

type CalendarGridViewProps = {
  events: CalendarEventRecord[];
  onEventClick: (event: CalendarEventRecord) => void;
  onCreateEvent: () => void;
};

const CalendarGridView = ({ events, onEventClick, onCreateEvent }: CalendarGridViewProps) => {
  const [view, setView] = useState<CalendarViewMode>("month");
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const today = useMemo(() => new Date(), []);

  const navigate = (direction: -1 | 1) => {
    const next = new Date(currentDate);
    if (view === "day") next.setDate(next.getDate() + direction);
    else if (view === "week") next.setDate(next.getDate() + direction * 7);
    else if (view === "month") next.setMonth(next.getMonth() + direction);
    else next.setFullYear(next.getFullYear() + direction);
    setCurrentDate(next);
  };

  const goToToday = () => setCurrentDate(new Date());

  const title = useMemo(() => {
    if (view === "year") return String(currentDate.getFullYear());
    if (view === "month")
      return `${CAL_MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    if (view === "week") {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - start.getDay());
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    }
    return currentDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [view, currentDate]);

  const handleMonthClick = (monthIdx: number) => {
    const next = new Date(currentDate);
    next.setMonth(monthIdx);
    setCurrentDate(next);
    setView("month");
  };

  const viewButtons: { id: CalendarViewMode; label: string }[] = [
    { id: "day", label: "Day" },
    { id: "week", label: "Week" },
    { id: "month", label: "Month" },
    { id: "year", label: "Year" },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e2e9f5] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1f8] px-5 py-3">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e9f5] bg-white text-[var(--color-tertiary)] transition hover:bg-[#f0f5ff]"
            aria-label="Previous"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="min-w-[200px] text-center text-sm font-bold text-[var(--color-tertiary)]">
            {title}
          </span>
          <button
            onClick={() => navigate(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e9f5] bg-white text-[var(--color-tertiary)] transition hover:bg-[#f0f5ff]"
            aria-label="Next"
          >
            <ChevronRight size={15} />
          </button>
          <button
            onClick={goToToday}
            className="rounded-lg border border-[#e2e9f5] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-tertiary)] transition hover:bg-[#f0f5ff]"
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-[#e2e9f5] bg-[#f8faff] p-0.5">
            {viewButtons.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setView(id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  view === id
                    ? "bg-white text-[var(--color-tertiary)] shadow-sm"
                    : "text-[#8b99b6] hover:text-[var(--color-tertiary)]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button size="sm" className="gap-1.5" onClick={onCreateEvent}>
            <Plus size={13} />
            Add event
          </Button>
        </div>
      </div>

      <div>
        {view === "month" && (
          <MonthView
            events={events}
            currentDate={currentDate}
            today={today}
            onEventClick={onEventClick}
          />
        )}
        {view === "week" && (
          <WeekView
            events={events}
            currentDate={currentDate}
            today={today}
            onEventClick={onEventClick}
          />
        )}
        {view === "day" && (
          <DayView
            events={events}
            currentDate={currentDate}
            onEventClick={onEventClick}
          />
        )}
        {view === "year" && (
          <YearView
            events={events}
            currentDate={currentDate}
            today={today}
            onMonthClick={handleMonthClick}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#eef1f8] px-5 py-2.5">
        {Object.entries(EVENT_COLORS).map(([type, colors]) => (
          <div key={type} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors.dot }} />
            <span className="text-[11px] text-[#6b7280]">{type}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export const CalendarPage = () => {
  usePageTitle("Calendar");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const [editEventTarget, setEditEventTarget] = useState<CalendarEventRecord | null>(null);
  const [deleteEventTarget, setDeleteEventTarget] = useState<CalendarEventRecord | null>(null);
  const [editTemplateTarget, setEditTemplateTarget] = useState<CalendarScheduleTemplateRecord | null>(null);
  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState<CalendarScheduleTemplateRecord | null>(null);
  const [publishTemplateTarget, setPublishTemplateTarget] = useState<CalendarScheduleTemplateRecord | null>(null);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [createTemplateOpen, setCreateTemplateOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openPanel, setOpenPanel] = useState<"settings" | "templates" | "booking" | null>(null);

  const settingsForm = useForm<SettingsFormValues>({
    resolver: zodResolver(calendarSettingsSchema),
    defaultValues: {
      name: "",
      description: "",
      timezone: "UTC",
    },
  });
  const createEventForm = useForm<EventCreateFormValues>({
    resolver: zodResolver(eventCreateSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      eventType: "Practice",
      ownerType: "Club",
      ownerId: "",
      startsAtUtc: "",
      endsAtUtc: "",
      location: "",
      resourceId: "",
    },
  });
  const updateEventForm = useForm<EventUpdateFormValues>({
    resolver: zodResolver(eventUpdateSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      eventType: "Practice",
      ownerType: "Club",
      ownerId: "",
      startsAtUtc: "",
      endsAtUtc: "",
      location: "",
      resourceId: "",
      removeResource: false,
    },
  });
  const createTemplateForm = useForm<TemplateCreateFormValues>({
    resolver: zodResolver(templateCreateSchema),
    defaultValues: {
      sportId: "",
      name: "",
      description: "",
      isActive: true,
    },
  });
  const updateTemplateForm = useForm<TemplateUpdateFormValues>({
    resolver: zodResolver(templateUpdateSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: true,
    },
  });
  const publishTemplateForm = useForm<TemplatePublishFormValues>({
    resolver: zodResolver(templatePublishSchema),
    defaultValues: {
      startsAtUtc: "",
      endsAtUtc: "",
    },
  });
  const bookingForm = useForm<BookingValidationFormValues>({
    resolver: zodResolver(bookingValidationSchema),
    defaultValues: {
      resourceId: "",
      startsAtUtc: "",
      endsAtUtc: "",
      currentEventId: "",
    },
  });

  const clubCalendarQuery = useQuery({
    queryKey: ["calendar", "club", selectedClubId],
    queryFn: () => calendarService.getClubCalendar(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });
  const eventsQuery = useQuery({
    queryKey: ["calendar", "events", selectedClubId],
    queryFn: () => calendarService.getEvents(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });
  const myEventsQuery = useQuery({
    queryKey: ["calendar", "events", "mine", selectedClubId],
    queryFn: () => calendarService.getMyEvents(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });
  const templatesQuery = useQuery({
    queryKey: ["calendar", "templates", selectedClubId],
    queryFn: () => calendarService.getTemplates(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const updateCalendarMutation = useMutation({
    mutationFn: (values: SettingsFormValues) => {
      const payload: ClubCalendarUpdateRequest = {
        name: values.name.trim(),
        description: values.description?.trim() || null,
        timezone: values.timezone.trim(),
      };
      return calendarService.updateClubCalendar(selectedClubId!, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Calendar settings updated", "success");
      void queryClient.invalidateQueries({ queryKey: ["calendar", "club", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const createEventMutation = useMutation({
    mutationFn: (values: EventCreateFormValues) => {
      const payload: CalendarEventCreateRequest = {
        title: values.title.trim(),
        description: values.description?.trim() || null,
        category: values.category?.trim() || null,
        eventType: values.eventType,
        ownerType: values.ownerType,
        ownerId: values.ownerId?.trim() || null,
        isAllDay: false,
        startsAtUtc: fromDatetimeLocalInput(values.startsAtUtc),
        endsAtUtc: fromDatetimeLocalInput(values.endsAtUtc),
        location: values.location?.trim() || null,
        resourceId: values.resourceId?.trim() || null,
      };
      return calendarService.createEvent(selectedClubId!, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Event created", "success");
      setCreateEventOpen(false);
      createEventForm.reset();
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events", selectedClubId] });
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events", "mine", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const updateEventMutation = useMutation({
    mutationFn: (values: EventUpdateFormValues) => {
      const payload: CalendarEventUpdateRequest = {
        title: values.title.trim(),
        description: values.description?.trim() || null,
        category: values.category?.trim() || null,
        eventType: values.eventType,
        ownerType: values.ownerType,
        ownerId: values.ownerId?.trim() || null,
        startsAtUtc: fromDatetimeLocalInput(values.startsAtUtc),
        endsAtUtc: fromDatetimeLocalInput(values.endsAtUtc),
        location: values.location?.trim() || null,
        resourceId: values.removeResource ? null : values.resourceId?.trim() || null,
        removeResource: values.removeResource,
      };
      return calendarService.updateEvent(selectedClubId!, editEventTarget!.id, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Event updated", "success");
      setEditEventTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events", selectedClubId] });
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events", "mine", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const deleteEventMutation = useMutation({
    mutationFn: (eventId: string) => calendarService.deleteEvent(selectedClubId!, eventId),
    onSuccess: (response) => {
      pushToast(response.message ?? "Event deleted", "success");
      setDeleteEventTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events", selectedClubId] });
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events", "mine", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const createTemplateMutation = useMutation({
    mutationFn: (values: TemplateCreateFormValues) => {
      const payload: CalendarScheduleTemplateCreateRequest = {
        sportId: values.sportId.trim(),
        name: values.name.trim(),
        description: values.description?.trim() || null,
        isActive: values.isActive,
      };
      return calendarService.createTemplate(selectedClubId!, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Template created", "success");
      setCreateTemplateOpen(false);
      createTemplateForm.reset();
      void queryClient.invalidateQueries({ queryKey: ["calendar", "templates", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const updateTemplateMutation = useMutation({
    mutationFn: (values: TemplateUpdateFormValues) => {
      const payload: CalendarScheduleTemplateUpdateRequest = {
        name: values.name.trim(),
        description: values.description?.trim() || null,
        isActive: values.isActive,
      };
      return calendarService.updateTemplate(selectedClubId!, editTemplateTarget!.id, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Template updated", "success");
      setEditTemplateTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["calendar", "templates", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const deleteTemplateMutation = useMutation({
    mutationFn: (templateId: string) => calendarService.deleteTemplate(selectedClubId!, templateId),
    onSuccess: (response) => {
      pushToast(response.message ?? "Template deleted", "success");
      setDeleteTemplateTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["calendar", "templates", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const publishTemplateMutation = useMutation({
    mutationFn: (values: TemplatePublishFormValues) => {
      const payload: CalendarScheduleTemplatePublishRequest = {
        startsAtUtc: fromDatetimeLocalInput(values.startsAtUtc),
        endsAtUtc: fromDatetimeLocalInput(values.endsAtUtc),
      };
      return calendarService.publishTemplate(selectedClubId!, publishTemplateTarget!.id, payload);
    },
    onSuccess: (response) => {
      pushToast(response.message ?? "Template published", "success");
      setPublishTemplateTarget(null);
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });
  const validateBookingMutation = useMutation({
    mutationFn: (values: BookingValidationFormValues) => {
      const payload: ResourceBookingPreviewRequest = {
        resourceId: values.resourceId.trim(),
        startsAtUtc: fromDatetimeLocalInput(values.startsAtUtc),
        endsAtUtc: fromDatetimeLocalInput(values.endsAtUtc),
        currentEventId: values.currentEventId?.trim() || null,
      };
      return calendarService.validateResourceBooking(selectedClubId!, payload);
    },
    onSuccess: (response) => {
      const available = response.data?.available;
      pushToast(
        available === true ? "Resource is available in selected window" : available === false ? "Resource has conflicts" : "Validation completed",
        available === false ? "error" : "success",
      );
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const events = useMemo(() => eventsQuery.data?.data ?? [], [eventsQuery.data?.data]);
  const myEvents = useMemo(() => myEventsQuery.data?.data ?? [], [myEventsQuery.data?.data]);
  const templates = useMemo(() => templatesQuery.data?.data ?? [], [templatesQuery.data?.data]);

  const handleCalendarEventClick = (event: CalendarEventRecord) => {
    setEditEventTarget(event);
    updateEventForm.reset({
      title: event.title ?? "",
      description: event.description ?? "",
      category: event.category ?? "",
      eventType:
        event.eventType === "Game" ||
        event.eventType === "Practice" ||
        event.eventType === "Meeting" ||
        event.eventType === "Camp" ||
        event.eventType === "Cup" ||
        event.eventType === "Other"
          ? event.eventType
          : "Practice",
      ownerType:
        event.ownerType === "Club" ||
        event.ownerType === "Sport" ||
        event.ownerType === "Group" ||
        event.ownerType === "User"
          ? event.ownerType
          : "Club",
      ownerId: event.ownerId ?? "",
      startsAtUtc: toDatetimeLocalInput(event.startsAtUtc),
      endsAtUtc: toDatetimeLocalInput(event.endsAtUtc),
      location: event.location ?? "",
      resourceId: event.resourceId ?? "",
      removeResource: false,
    });
  };

  if (!selectedClubId) {
    return (
      <EmptyState
        title="No active club selected"
        description="Select a club workspace before managing calendar endpoints."
      />
    );
  }

  if (eventsQuery.isLoading) {
    return <PageLoader label="Loading calendar events..." />;
  }

  if (eventsQuery.isError) {
    return (
      <EmptyState
        title="Calendar unavailable"
        description="Could not fetch calendar events. Verify club access and API connectivity."
      />
    );
  }

  const calendarInfo = clubCalendarQuery.data?.data;
  if (calendarInfo && !settingsForm.formState.isDirty) {
    const currentValues = settingsForm.getValues();
    if (!currentValues.name && !currentValues.description) {
      settingsForm.reset({
        name: calendarInfo.name ?? "",
        description: calendarInfo.description ?? "",
        timezone: calendarInfo.timezone ?? "UTC",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
          />
        </div>
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Calendar Management</h1>
            <p className="mt-1 text-sm text-[#8aabcf]">
              Manage your club calendar settings, events, schedule templates, and resource checks.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-white/10 px-3 py-2 text-xs text-white/85">
              Club: <span className="font-mono">{selectedClubId}</span>
            </div>
            <div className="relative">
              {menuOpen && (
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              )}
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                aria-label="More options"
              >
                <MoreVertical size={16} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-[#e2e9f5] bg-white shadow-xl">
                  <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#aab3c8]">
                    Settings
                  </p>
                  {(
                    [
                      { key: "settings", icon: <Settings size={14} />, label: "Club Calendar Settings", desc: "Name, timezone & description" },
                      { key: "templates", icon: <Shield size={14} />, label: "Schedule Templates", desc: "Create & publish templates" },
                      { key: "booking", icon: <CalendarClock size={14} />, label: "Resource Booking", desc: "Check resource availability" },
                    ] as const
                  ).map(({ key, icon, label, desc }) => (
                    <button
                      key={key}
                      onClick={() => { setMenuOpen(false); setOpenPanel(key); }}
                      className="flex w-full items-start gap-3 px-3 py-2.5 text-left transition hover:bg-[#f4f7ff]"
                    >
                      <span className="mt-0.5 text-[var(--color-primary)]">{icon}</span>
                      <span>
                        <p className="text-xs font-semibold text-[var(--color-tertiary)]">{label}</p>
                        <p className="text-[10px] text-[#8b99b6]">{desc}</p>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CalendarGridView
        events={events}
        onEventClick={handleCalendarEventClick}
        onCreateEvent={() => setCreateEventOpen(true)}
      />

      <section className="rounded-2xl border border-[#e2e9f5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-tertiary)]">Calendar Events</h2>
            <p className="mt-1 text-sm text-[#7d8ba9]">View, create, and manage all events on this club calendar.</p>
          </div>
          <Button className="gap-2" onClick={() => setCreateEventOpen(true)}>
            <Plus size={14} />
            Create event
          </Button>
        </div>

        {events.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#f8faff] p-4 text-sm text-[#7d8ba9]">No events found for this club.</p>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {events.map((event) => (
              <div key={event.id} className="rounded-xl border border-[#edf1fb] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--color-tertiary)]">{event.title ?? "Untitled event"}</p>
                    <p className="mt-0.5 text-xs text-[#8b99b6]">
                      {event.eventType ?? "Unknown"} · {event.ownerType ?? "Owner n/a"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditEventTarget(event);
                        updateEventForm.reset({
                          title: event.title ?? "",
                          description: event.description ?? "",
                          category: event.category ?? "",
                          eventType:
                            event.eventType === "Game" ||
                            event.eventType === "Practice" ||
                            event.eventType === "Meeting" ||
                            event.eventType === "Camp" ||
                            event.eventType === "Cup" ||
                            event.eventType === "Other"
                              ? event.eventType
                              : "Practice",
                          ownerType:
                            event.ownerType === "Club" ||
                            event.ownerType === "Sport" ||
                            event.ownerType === "Group" ||
                            event.ownerType === "User"
                              ? event.ownerType
                              : "Club",
                          ownerId: event.ownerId ?? "",
                          startsAtUtc: toDatetimeLocalInput(event.startsAtUtc),
                          endsAtUtc: toDatetimeLocalInput(event.endsAtUtc),
                          location: event.location ?? "",
                          resourceId: event.resourceId ?? "",
                          removeResource: false,
                        });
                      }}
                    >
                      <Pencil size={12} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeleteEventTarget(event)}>
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[#67789d]">
                  <CalendarClock size={12} className="mr-1 inline" />
                  {displayDateTime(event.startsAtUtc)} to {displayDateTime(event.endsAtUtc)}
                </p>
                <p className="mt-1 text-xs text-[#67789d]">Location: {event.location ?? "N/A"}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 rounded-xl border border-dashed border-[#d8e0f0] bg-[#fbfcff] p-4">
          <p className="text-sm font-semibold text-[var(--color-tertiary)]">My events ({myEvents.length})</p>
          <p className="mt-1 text-xs text-[#7d8ba9]">Events currently assigned to your user account.</p>
          {myEventsQuery.isError ? (
            <p className="mt-2 text-xs text-[var(--color-secondary)]">
              Could not load personal events for this user. Club events are still available above.
            </p>
          ) : null}
        </div>
      </section>

      <Modal
        isOpen={openPanel === "settings"}
        onClose={() => setOpenPanel(null)}
        title="Club Calendar Settings"
        description="Update the calendar name, description, and timezone for this club."
      >
        {clubCalendarQuery.isError ? (
          <p className="mb-3 rounded-xl bg-[#fff4f5] px-3 py-2 text-xs text-[var(--color-secondary)]">
            Could not load calendar settings for this account. Events can still be managed.
          </p>
        ) : null}
        <form className="space-y-3" onSubmit={settingsForm.handleSubmit((values) => updateCalendarMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Calendar name</label>
            <Input {...settingsForm.register("name")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Timezone</label>
            <Input {...settingsForm.register("timezone")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Textarea rows={2} className="min-h-0" {...settingsForm.register("description")} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenPanel(null)}>Cancel</Button>
            <Button type="submit" isLoading={updateCalendarMutation.isPending}>Save settings</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={openPanel === "templates"}
        onClose={() => setOpenPanel(null)}
        title="Schedule Templates"
        description="Create reusable weekly schedule templates and publish them to generate calendar events."
      >
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button className="gap-2" size="sm" onClick={() => { setOpenPanel(null); setCreateTemplateOpen(true); }}>
              <Plus size={13} />
              Create template
            </Button>
          </div>
          {templatesQuery.isError ? (
            <p className="rounded-xl bg-[#fff4f5] p-4 text-sm text-[var(--color-secondary)]">
              Could not load schedule templates for this account.
            </p>
          ) : templates.length === 0 ? (
            <p className="rounded-xl bg-[#f8faff] p-4 text-sm text-[#7d8ba9]">No templates found for this club.</p>
          ) : (
            <div className="grid gap-3">
              {templates.map((template) => (
                <div key={template.id} className="rounded-xl border border-[#edf1fb] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--color-tertiary)]">{template.name ?? "Untitled template"}</p>
                      <p className="mt-0.5 text-xs text-[#8b99b6]">
                        Sport: {template.sportId ?? "N/A"} · {template.isActive ? "Active" : "Inactive"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditTemplateTarget(template);
                          updateTemplateForm.reset({
                            name: template.name ?? "",
                            description: template.description ?? "",
                            isActive: Boolean(template.isActive),
                          });
                        }}
                      >
                        <Pencil size={12} />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPublishTemplateTarget(template);
                          publishTemplateForm.reset({ startsAtUtc: "", endsAtUtc: "" });
                        }}
                      >
                        Publish
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setDeleteTemplateTarget(template)}>
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#67789d]">{template.description ?? "No description"}</p>
                  <p className="mt-1 text-xs text-[#67789d]">Bookings: {template.bookings?.length ?? 0}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={openPanel === "booking"}
        onClose={() => setOpenPanel(null)}
        title="Resource Booking Validation"
        description="Check whether a resource is available for a selected date/time window."
      >
        <form className="space-y-3" onSubmit={bookingForm.handleSubmit((values) => validateBookingMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Resource ID</label>
            <Input {...bookingForm.register("resourceId")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Current Event ID (optional)</label>
            <Input {...bookingForm.register("currentEventId")} />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Starts at (UTC)</label>
              <Input type="datetime-local" {...bookingForm.register("startsAtUtc")} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ends at (UTC)</label>
              <Input type="datetime-local" {...bookingForm.register("endsAtUtc")} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenPanel(null)}>Cancel</Button>
            <Button type="submit" isLoading={validateBookingMutation.isPending}>Validate booking window</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={createEventOpen}
        onClose={() => setCreateEventOpen(false)}
        title="Create calendar event"
        description="Create a new event on this club calendar."
      >
        <form className="space-y-3" onSubmit={createEventForm.handleSubmit((values) => createEventMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Title</label>
            <Input {...createEventForm.register("title")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Textarea rows={2} className="min-h-0" {...createEventForm.register("description")} />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Category</label>
              <Input {...createEventForm.register("category")} placeholder="Match, Training, Meeting..." />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Event type</label>
              <Select options={eventTypeOptions} value={createEventForm.watch("eventType")} onChange={(value) => createEventForm.setValue("eventType", value as CalendarEventType, { shouldValidate: true })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Owner type</label>
              <Select options={ownerTypeOptions} value={createEventForm.watch("ownerType")} onChange={(value) => createEventForm.setValue("ownerType", value as CalendarOwnerType, { shouldValidate: true })} />
            </div>
          </div>
          {createEventForm.formState.errors.category ? (
            <p className="text-xs text-[var(--color-secondary)]">{createEventForm.formState.errors.category.message}</p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Starts at (UTC)</label>
              <Input type="datetime-local" {...createEventForm.register("startsAtUtc")} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ends at (UTC)</label>
              <Input type="datetime-local" {...createEventForm.register("endsAtUtc")} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateEventOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createEventMutation.isPending}>Create event</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editEventTarget)}
        onClose={() => setEditEventTarget(null)}
        title="Edit event"
        description={editEventTarget ? `Update "${editEventTarget.title ?? "event"}"` : "Update event details"}
      >
        <form className="space-y-3" onSubmit={updateEventForm.handleSubmit((values) => updateEventMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Title</label>
            <Input {...updateEventForm.register("title")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Textarea rows={2} className="min-h-0" {...updateEventForm.register("description")} />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Event type</label>
              <Select options={eventTypeOptions} value={updateEventForm.watch("eventType")} onChange={(value) => updateEventForm.setValue("eventType", value as CalendarEventType, { shouldValidate: true })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Owner type</label>
              <Select options={ownerTypeOptions} value={updateEventForm.watch("ownerType")} onChange={(value) => updateEventForm.setValue("ownerType", value as CalendarOwnerType, { shouldValidate: true })} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Starts at (UTC)</label>
              <Input type="datetime-local" {...updateEventForm.register("startsAtUtc")} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ends at (UTC)</label>
              <Input type="datetime-local" {...updateEventForm.register("endsAtUtc")} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Resource ID</label>
              <Input {...updateEventForm.register("resourceId")} />
            </div>
            <label className="mt-6 flex items-center gap-2 text-sm text-[var(--color-tertiary)]">
              <input type="checkbox" {...updateEventForm.register("removeResource")} />
              Remove current resource
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditEventTarget(null)}>Cancel</Button>
            <Button type="submit" isLoading={updateEventMutation.isPending}>Save event</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteEventTarget)}
        onClose={() => setDeleteEventTarget(null)}
        title="Delete event"
        description={deleteEventTarget ? `Delete event "${deleteEventTarget.title ?? deleteEventTarget.id}"` : undefined}
      >
        <div className="space-y-3">
          <p className="text-sm text-[#5e6a86]">This action permanently removes this event from the calendar.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteEventTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" isLoading={deleteEventMutation.isPending} onClick={() => deleteEventMutation.mutate(deleteEventTarget!.id)}>Delete event</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={createTemplateOpen}
        onClose={() => setCreateTemplateOpen(false)}
        title="Create schedule template"
        description="Create a reusable weekly schedule template."
      >
        <form className="space-y-3" onSubmit={createTemplateForm.handleSubmit((values) => createTemplateMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Sport ID</label>
            <Input {...createTemplateForm.register("sportId")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Template name</label>
            <Input {...createTemplateForm.register("name")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Textarea rows={2} className="min-h-0" {...createTemplateForm.register("description")} />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--color-tertiary)]">
            <input type="checkbox" {...createTemplateForm.register("isActive")} />
            Active template
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateTemplateOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createTemplateMutation.isPending}>Create template</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTemplateTarget)}
        onClose={() => setEditTemplateTarget(null)}
        title="Edit schedule template"
        description={editTemplateTarget ? `Update "${editTemplateTarget.name ?? "template"}"` : "Update template details"}
      >
        <form className="space-y-3" onSubmit={updateTemplateForm.handleSubmit((values) => updateTemplateMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Template name</label>
            <Input {...updateTemplateForm.register("name")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <Textarea rows={2} className="min-h-0" {...updateTemplateForm.register("description")} />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--color-tertiary)]">
            <input type="checkbox" {...updateTemplateForm.register("isActive")} />
            Active template
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditTemplateTarget(null)}>Cancel</Button>
            <Button type="submit" isLoading={updateTemplateMutation.isPending}>Save template</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTemplateTarget)}
        onClose={() => setDeleteTemplateTarget(null)}
        title="Delete template"
        description={deleteTemplateTarget ? `Delete template "${deleteTemplateTarget.name ?? deleteTemplateTarget.id}"` : undefined}
      >
        <div className="space-y-3">
          <p className="text-sm text-[#5e6a86]">This action permanently removes this schedule template.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTemplateTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" isLoading={deleteTemplateMutation.isPending} onClick={() => deleteTemplateMutation.mutate(deleteTemplateTarget!.id)}>Delete template</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(publishTemplateTarget)}
        onClose={() => setPublishTemplateTarget(null)}
        title="Publish template"
        description={publishTemplateTarget ? `Publish "${publishTemplateTarget.name ?? "template"}" to create calendar entries` : "Publish template"}
      >
        <form className="space-y-3" onSubmit={publishTemplateForm.handleSubmit((values) => publishTemplateMutation.mutate(values))}>
          <div>
            <label className="mb-1 block text-sm font-medium">Starts at (UTC)</label>
            <Input type="datetime-local" {...publishTemplateForm.register("startsAtUtc")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Ends at (UTC)</label>
            <Input type="datetime-local" {...publishTemplateForm.register("endsAtUtc")} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPublishTemplateTarget(null)}>Cancel</Button>
            <Button type="submit" isLoading={publishTemplateMutation.isPending}>Publish</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
