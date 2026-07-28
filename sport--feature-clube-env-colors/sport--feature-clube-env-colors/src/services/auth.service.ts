import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  RegisterContactRequest,
  RegisterContactResponse,
  RegisterRequest,
  RegisterResponse,
} from "@/services/api/swagger-contract";

type ApiErrorPayload = {
  message?: string;
  errors?: unknown;
};

const getApiErrorMessage = (error: unknown, fallbackMessage: string) => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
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

export const authService = {
  async login(payload: LoginRequest) {
    try {
      const { data } = await apiClient.post<LoginResponse>(endpoints.auth.login, payload);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Login failed. Please try again."));
    }
  },
  async register(payload: RegisterRequest) {
    try {
      const { data } = await apiClient.post<RegisterResponse>(endpoints.auth.register, payload);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Registration failed. Please try again."));
    }
  },
  async registerContact(payload: RegisterContactRequest) {
    try {
      const { data } = await apiClient.post<RegisterContactResponse>(endpoints.auth.registerContact, payload);
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Invitation registration failed. Please try again."));
    }
  },
  async me() {
    const { data } = await apiClient.get<MeResponse>(endpoints.auth.me);
    return data;
  },
};
