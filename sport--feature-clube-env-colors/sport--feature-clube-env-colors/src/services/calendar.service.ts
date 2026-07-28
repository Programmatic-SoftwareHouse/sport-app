import axios from "axios";
import type { ApiResponse } from "@/types/api";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  CalendarEventCreateRequest,
  CalendarEventDetailsResponse,
  CalendarEventMutationResponse,
  CalendarEventRecord,
  CalendarEventUpdateRequest,
  CalendarListResponse,
  CalendarScheduleTemplateCreateRequest,
  CalendarScheduleTemplatePublishRequest,
  CalendarScheduleTemplateRecord,
  CalendarScheduleTemplateUpdateRequest,
  ClubCalendarMutationResponse,
  ClubCalendarRecord,
  ClubCalendarResponse,
  ClubCalendarUpdateRequest,
  JsonPatchOperation,
  MyCalendarListResponse,
  ResourceBookingPreviewRequest,
  ResourceBookingValidationResponse,
  TemplateDetailsResponse,
  TemplateListResponse,
  TemplateMutationResponse,
} from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const getCalendarApiErrorMessage = (error: unknown, fallbackMessage: string) => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const errorItems = error.response?.data?.errors;
    if (Array.isArray(errorItems) && errorItems.length > 0) {
      const combined = errorItems
        .map((item) => item.message?.trim())
        .filter((message): message is string => Boolean(message))
        .join(" ");
      if (combined) {
        return combined;
      }
    }

    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
};

const byClubPath = (clubId: string) => endpoints.calendar.byClub.replace(":clubId", clubId);
const eventsPath = (clubId: string) => endpoints.calendar.events.replace(":clubId", clubId);
const myEventsPath = (clubId: string) => endpoints.calendar.myEvents.replace(":clubId", clubId);
const eventByIdPath = (clubId: string, eventId: string) =>
  endpoints.calendar.eventById.replace(":clubId", clubId).replace(":eventId", eventId);
const validateBookingPath = (clubId: string) => endpoints.calendar.validateBooking.replace(":clubId", clubId);
const templatesPath = (clubId: string) => endpoints.calendar.templates.replace(":clubId", clubId);
const templateByIdPath = (clubId: string, templateId: string) =>
  endpoints.calendar.templateById.replace(":clubId", clubId).replace(":templateId", templateId);
const templatePublishPath = (clubId: string, templateId: string) =>
  endpoints.calendar.templatePublish.replace(":clubId", clubId).replace(":templateId", templateId);

const normalizeCalendar = (value: unknown): ClubCalendarRecord | null => {
  if (!isRecord(value)) return null;
  return {
    id: typeof value.id === "string" ? value.id : undefined,
    clubId: typeof value.clubId === "string" ? value.clubId : undefined,
    name: typeof value.name === "string" || value.name === null ? value.name : null,
    description: typeof value.description === "string" || value.description === null ? value.description : null,
    timezone: typeof value.timezone === "string" || value.timezone === null ? value.timezone : null,
  };
};

const normalizeEvent = (value: unknown): CalendarEventRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  return {
    id: value.id,
    title: typeof value.title === "string" || value.title === null ? value.title : null,
    description: typeof value.description === "string" || value.description === null ? value.description : null,
    category: typeof value.category === "string" || value.category === null ? value.category : null,
    eventType: typeof value.eventType === "string" || value.eventType === null ? value.eventType : null,
    ownerType: typeof value.ownerType === "string" || value.ownerType === null ? value.ownerType : null,
    ownerId: typeof value.ownerId === "string" || value.ownerId === null ? value.ownerId : null,
    isAllDay: typeof value.isAllDay === "boolean" ? value.isAllDay : null,
    startsAtUtc: typeof value.startsAtUtc === "string" || value.startsAtUtc === null ? value.startsAtUtc : null,
    endsAtUtc: typeof value.endsAtUtc === "string" || value.endsAtUtc === null ? value.endsAtUtc : null,
    location: typeof value.location === "string" || value.location === null ? value.location : null,
    matchId: typeof value.matchId === "string" || value.matchId === null ? value.matchId : null,
    resourceId: typeof value.resourceId === "string" || value.resourceId === null ? value.resourceId : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
  };
};

const normalizeTemplate = (value: unknown): CalendarScheduleTemplateRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  return {
    id: value.id,
    sportId: typeof value.sportId === "string" || value.sportId === null ? value.sportId : null,
    name: typeof value.name === "string" || value.name === null ? value.name : null,
    description: typeof value.description === "string" || value.description === null ? value.description : null,
    isActive: typeof value.isActive === "boolean" ? value.isActive : null,
    bookings: Array.isArray(value.bookings) ? (value.bookings as CalendarScheduleTemplateRecord["bookings"]) : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
  };
};

const normalizeList = <T>(value: unknown, mapper: (item: unknown) => T | null): T[] => {
  if (Array.isArray(value)) {
    return value.map(mapper).filter((item): item is T => Boolean(item));
  }
  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.map(mapper).filter((item): item is T => Boolean(item));
  }
  return [];
};

type EventsQueryParams = {
  startUtc?: string;
  endUtc?: string;
  resourceId?: string;
  eventType?: string;
  ownerType?: string;
  ownerId?: string;
  includeChildren?: boolean;
};

export const calendarService = {
  async getClubCalendar(clubId: string) {
    try {
      const { data } = await apiClient.get<ClubCalendarResponse>(byClubPath(clubId));
      return { ...data, data: normalizeCalendar(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to load club calendar."));
    }
  },

  async updateClubCalendar(clubId: string, payload: ClubCalendarUpdateRequest) {
    try {
      const { data } = await apiClient.put<ClubCalendarMutationResponse>(byClubPath(clubId), payload);
      if (!data.success) throw new Error(data.message || "Failed to update club calendar.");
      return { ...data, data: normalizeCalendar(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to update club calendar."));
    }
  },

  async patchClubCalendar(clubId: string, payload: JsonPatchOperation[]) {
    try {
      const { data } = await apiClient.patch<ClubCalendarMutationResponse>(byClubPath(clubId), payload);
      if (!data.success) throw new Error(data.message || "Failed to patch club calendar.");
      return { ...data, data: normalizeCalendar(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to patch club calendar."));
    }
  },

  async getEvents(clubId: string, params?: EventsQueryParams) {
    try {
      const mergedParams: EventsQueryParams = {
        includeChildren: true,
        ...(params ?? {}),
      };
      const { data } = await apiClient.get<CalendarListResponse>(eventsPath(clubId), { params: mergedParams });
      return { ...data, data: normalizeList(data.data, normalizeEvent) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to load calendar events."));
    }
  },

  async getMyEvents(clubId: string, params?: Pick<EventsQueryParams, "startUtc" | "endUtc">) {
    try {
      const { data } = await apiClient.get<MyCalendarListResponse>(myEventsPath(clubId), { params });
      return { ...data, data: normalizeList(data.data, normalizeEvent) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to load my calendar events."));
    }
  },

  async getEventById(clubId: string, eventId: string) {
    try {
      const { data } = await apiClient.get<CalendarEventDetailsResponse>(eventByIdPath(clubId, eventId));
      return { ...data, data: normalizeEvent(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to load event details."));
    }
  },

  async createEvent(clubId: string, payload: CalendarEventCreateRequest) {
    try {
      const { data } = await apiClient.post<CalendarEventMutationResponse>(eventsPath(clubId), payload);
      if (!data.success) throw new Error(data.message || "Failed to create event.");
      return { ...data, data: normalizeEvent(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to create event."));
    }
  },

  async updateEvent(clubId: string, eventId: string, payload: CalendarEventUpdateRequest) {
    try {
      const { data } = await apiClient.put<CalendarEventMutationResponse>(eventByIdPath(clubId, eventId), payload);
      if (!data.success) throw new Error(data.message || "Failed to update event.");
      return { ...data, data: normalizeEvent(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to update event."));
    }
  },

  async deleteEvent(clubId: string, eventId: string) {
    try {
      const { data } = await apiClient.delete<ApiResponse<null>>(eventByIdPath(clubId, eventId));
      if (!data.success) throw new Error(data.message || "Failed to delete event.");
      return data;
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to delete event."));
    }
  },

  async validateResourceBooking(clubId: string, payload: ResourceBookingPreviewRequest) {
    try {
      const { data } = await apiClient.post<ResourceBookingValidationResponse>(validateBookingPath(clubId), payload);
      return data;
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to validate resource booking."));
    }
  },

  async getTemplates(clubId: string, sportId?: string) {
    try {
      const { data } = await apiClient.get<TemplateListResponse>(templatesPath(clubId), {
        params: sportId ? { sportId } : undefined,
      });
      return { ...data, data: normalizeList(data.data, normalizeTemplate) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to load schedule templates."));
    }
  },

  async getTemplateById(clubId: string, templateId: string) {
    try {
      const { data } = await apiClient.get<TemplateDetailsResponse>(templateByIdPath(clubId, templateId));
      return { ...data, data: normalizeTemplate(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to load schedule template details."));
    }
  },

  async createTemplate(clubId: string, payload: CalendarScheduleTemplateCreateRequest) {
    try {
      const { data } = await apiClient.post<TemplateMutationResponse>(templatesPath(clubId), payload);
      if (!data.success) throw new Error(data.message || "Failed to create schedule template.");
      return { ...data, data: normalizeTemplate(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to create schedule template."));
    }
  },

  async updateTemplate(clubId: string, templateId: string, payload: CalendarScheduleTemplateUpdateRequest) {
    try {
      const { data } = await apiClient.put<TemplateMutationResponse>(templateByIdPath(clubId, templateId), payload);
      if (!data.success) throw new Error(data.message || "Failed to update schedule template.");
      return { ...data, data: normalizeTemplate(data.data) };
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to update schedule template."));
    }
  },

  async deleteTemplate(clubId: string, templateId: string) {
    try {
      const { data } = await apiClient.delete<ApiResponse<null>>(templateByIdPath(clubId, templateId));
      if (!data.success) throw new Error(data.message || "Failed to delete schedule template.");
      return data;
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to delete schedule template."));
    }
  },

  async publishTemplate(clubId: string, templateId: string, payload: CalendarScheduleTemplatePublishRequest) {
    try {
      const { data } = await apiClient.post<ApiResponse<unknown>>(templatePublishPath(clubId, templateId), payload);
      if (!data.success) throw new Error(data.message || "Failed to publish schedule template.");
      return data;
    } catch (error) {
      throw new Error(getCalendarApiErrorMessage(error, "Failed to publish schedule template."));
    }
  },
};
