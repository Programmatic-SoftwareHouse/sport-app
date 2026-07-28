import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  ClubResourceCreateRequest,
  ClubResourceMutationResponse,
  ClubResourceRecord,
  ClubResourcesListResponse,
  ClubResourceUpdateRequest,
  DeleteClubResourceResponse,
  DeleteReservationResponse,
  DeleteResourceTypeResponse,
  ReservationConfirmRequest,
  ReservationCreateRequest,
  ReservationMutationResponse,
  ReservationPatchRequest,
  ReservationRecord,
  ReservationsListResponse,
  ResourceTypeMutationResponse,
  ResourceTypeRecord,
  ResourceTypeRequest,
  ResourceTypesListResponse,
} from "@/services/api/swagger-contract";

type ApiErrorPayload = {
  message?: string;
  errors?: Array<{ message?: string }> | null;
};

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const errorItems = error.response?.data?.errors;
    if (Array.isArray(errorItems) && errorItems.length > 0) {
      const combined = errorItems
        .map((item) => item.message?.trim())
        .filter((msg): msg is string => Boolean(msg))
        .join(" ");
      if (combined) return combined;
    }
    const msg = error.response?.data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
};

const normalizeResourceTypeRecord = (value: unknown): ResourceTypeRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  const rawChildren = Array.isArray(value.children) ? value.children : [];
  return {
    id: value.id,
    parentId: typeof value.parentId === "string" ? value.parentId : null,
    name: typeof value.name === "string" ? value.name : null,
    slug: typeof value.slug === "string" ? value.slug : null,
    isActive: typeof value.isActive === "boolean" ? value.isActive : null,
    sortOrder: typeof value.sortOrder === "number" ? value.sortOrder : null,
    isGlobal: typeof value.isGlobal === "boolean" ? value.isGlobal : null,
    children: rawChildren
      .map(normalizeResourceTypeRecord)
      .filter((r): r is ResourceTypeRecord => Boolean(r)),
  };
};

const normalizeResourceRecord = (value: unknown): ClubResourceRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  return {
    id: value.id,
    clubId: typeof value.clubId === "string" ? value.clubId : null,
    resourceTypeId: typeof value.resourceTypeId === "string" ? value.resourceTypeId : null,
    resourceType: isRecord(value.resourceType) ? normalizeResourceTypeRecord(value.resourceType) : null,
    name: typeof value.name === "string" ? value.name : null,
    description: typeof value.description === "string" ? value.description : null,
    location: typeof value.location === "string" ? value.location : null,
    capacity: typeof value.capacity === "number" ? value.capacity : null,
    colorHex: typeof value.colorHex === "string" ? value.colorHex : null,
    isActive: typeof value.isActive === "boolean" ? value.isActive : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
  };
};

const coerceResourceList = (value: unknown): ClubResourceRecord[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeResourceRecord).filter((r): r is ClubResourceRecord => Boolean(r));
  }
  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.map(normalizeResourceRecord).filter((r): r is ClubResourceRecord => Boolean(r));
  }
  return [];
};

const normalizeReservationRecord = (value: unknown): ReservationRecord | null => {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  return {
    id: value.id,
    resourceId: typeof value.resourceId === "string" ? value.resourceId : null,
    startsAtUtc: typeof value.startsAtUtc === "string" ? value.startsAtUtc : null,
    endsAtUtc: typeof value.endsAtUtc === "string" ? value.endsAtUtc : null,
    attendeeCount: typeof value.attendeeCount === "number" ? value.attendeeCount : null,
    status: typeof value.status === "string" ? value.status : null,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : undefined,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
  };
};

const coerceReservationList = (value: unknown): ReservationRecord[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeReservationRecord).filter((r): r is ReservationRecord => Boolean(r));
  }
  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.map(normalizeReservationRecord).filter((r): r is ReservationRecord => Boolean(r));
  }
  return [];
};

export const resourcesService = {
  async getResourceTypes() {
    try {
      const { data } = await apiClient.get<ResourceTypesListResponse>(endpoints.resourceTypes.list);
      const items = Array.isArray(data.data)
        ? data.data.map(normalizeResourceTypeRecord).filter((r): r is ResourceTypeRecord => Boolean(r))
        : [];
      return { ...data, data: items };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load resource types."));
    }
  },


  async createResourceType(payload: ResourceTypeRequest) {
    try {
      const { data } = await apiClient.post<ResourceTypeMutationResponse>(endpoints.resourceTypes.list, payload);
      return { ...data, data: normalizeResourceTypeRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create resource type."));
    }
  },

  async updateResourceType(id: string, payload: ResourceTypeRequest) {
    try {
      const path = endpoints.resourceTypes.byId.replace(":id", id);
      const { data } = await apiClient.put<ResourceTypeMutationResponse>(path, payload);
      return { ...data, data: normalizeResourceTypeRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to update resource type."));
    }
  },

  async patchResourceType(id: string, payload: ResourceTypeRequest) {
    try {
      const path = endpoints.resourceTypes.byId.replace(":id", id);
      const { data } = await apiClient.patch<ResourceTypeMutationResponse>(path, payload);
      return { ...data, data: normalizeResourceTypeRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to patch resource type."));
    }
  },

  async deleteResourceType(id: string) {
    try {
      const path = endpoints.resourceTypes.byId.replace(":id", id);
      const { data } = await apiClient.delete<DeleteResourceTypeResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to delete resource type."));
    }
  },

  async getResources(clubId: string, includeInactive = false) {
    try {
      const path = endpoints.resources.list.replace(":clubId", clubId);
      const { data } = await apiClient.get<ClubResourcesListResponse>(path, {
        params: { includeInactive },
      });
      return { ...data, data: coerceResourceList(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load resources."));
    }
  },

  async createResource(clubId: string, payload: ClubResourceCreateRequest) {
    try {
      const path = endpoints.resources.list.replace(":clubId", clubId);
      const { data } = await apiClient.post<ClubResourceMutationResponse>(path, payload);
      return { ...data, data: normalizeResourceRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create resource."));
    }
  },

  async updateResource(clubId: string, resourceId: string, payload: ClubResourceUpdateRequest) {
    try {
      const path = endpoints.resources.byId.replace(":clubId", clubId).replace(":resourceId", resourceId);
      const { data } = await apiClient.put<ClubResourceMutationResponse>(path, payload);
      return { ...data, data: normalizeResourceRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to update resource."));
    }
  },

  async deleteResource(clubId: string, resourceId: string) {
    try {
      const path = endpoints.resources.byId.replace(":clubId", clubId).replace(":resourceId", resourceId);
      const { data } = await apiClient.delete<DeleteClubResourceResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to delete resource."));
    }
  },

  async getReservations(resourceId: string, params?: { startsAfterUtc?: string; endsBeforeUtc?: string }) {
    try {
      const path = endpoints.resources.reservations.replace(":resourceId", resourceId);
      const { data } = await apiClient.get<ReservationsListResponse>(path, { params });
      return { ...data, data: coerceReservationList(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load reservations."));
    }
  },

  async createReservation(resourceId: string, payload: ReservationCreateRequest) {
    try {
      const path = endpoints.resources.reservations.replace(":resourceId", resourceId);
      const { data } = await apiClient.post<ReservationMutationResponse>(path, payload);
      return { ...data, data: normalizeReservationRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create reservation."));
    }
  },

  async patchReservation(reservationId: string, payload: ReservationPatchRequest) {
    try {
      const path = endpoints.reservations.byId.replace(":reservationId", reservationId);
      const { data } = await apiClient.patch<ReservationMutationResponse>(path, payload);
      return { ...data, data: normalizeReservationRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to update reservation."));
    }
  },

  async confirmReservation(reservationId: string, payload: ReservationConfirmRequest) {
    try {
      const path = endpoints.reservations.confirm.replace(":reservationId", reservationId);
      const { data } = await apiClient.post<ReservationMutationResponse>(path, payload);
      return { ...data, data: normalizeReservationRecord(data.data) };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to confirm reservation."));
    }
  },

  async deleteReservation(reservationId: string) {
    try {
      const path = endpoints.reservations.byId.replace(":reservationId", reservationId);
      const { data } = await apiClient.delete<DeleteReservationResponse>(path);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to delete reservation."));
    }
  },
};
