import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type { ProfileResponse, UpdateProfileRequest, UpdateProfileResponse } from "@/services/api/swagger-contract";

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

const getProfileApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

export const profileService = {
  async getProfile() {
    const { data } = await apiClient.get<ProfileResponse>(endpoints.profile.me);
    return data;
  },
  async updateProfile(payload: UpdateProfileRequest) {
    try {
      const { data } = await apiClient.put<UpdateProfileResponse>(endpoints.profile.update, payload);
      if (!data.success) {
        const errorItems = (data as UpdateProfileResponse & { errors?: ValidationErrorItem[] | null }).errors;
        const combined = Array.isArray(errorItems)
          ? errorItems
              .map((item) => item.message?.trim())
              .filter((message): message is string => Boolean(message))
              .join(" ")
          : "";

        throw new Error(combined || data.message || "Profile update failed. Please check your input.");
      }
      return data;
    } catch (error) {
      throw new Error(getProfileApiErrorMessage(error, "Profile update failed. Please try again."));
    }
  },
};
