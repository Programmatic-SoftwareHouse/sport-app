import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  ClubLobbyDeleteFormResponse,
  ClubLobbyFormMutationResponse,
  ClubLobbyFormResponse,
  ClubLobbyFormsResponse,
  ClubLobbyMySubmissionResponse,
  ClubLobbyResponse,
  ClubLobbySubmitFormResponse,
  ClubLobbySubmissionsResponse,
  ClubRegistrationFormRecord,
  ClubRegistrationFormUpsertRequest,
  SubmitClubRegistrationFormRequest,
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
const isString = (value: unknown): value is string => typeof value === "string";
const toNullableString = (value: unknown): string | null => (isString(value) ? value : null);
const toOptionalString = (value: unknown): string | undefined => (isString(value) ? value : undefined);
const toNullableNumber = (value: unknown): number | null => (typeof value === "number" ? value : null);
const toNullableBoolean = (value: unknown): boolean | null => (typeof value === "boolean" ? value : null);

const pickArray = (value: unknown, keys: string[]): unknown[] | null => {
  if (!isRecord(value)) return null;
  for (const key of keys) {
    if (Array.isArray(value[key])) return value[key];
  }
  return null;
};

const getLobbyApiErrorMessage = (error: unknown, fallbackMessage: string) => {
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

const normalizeForm = (value: unknown): ClubRegistrationFormRecord | null => {
  if (!isRecord(value)) return null;
  const id = toNullableString(value.id) ?? toNullableString(value.formId) ?? toNullableString(value.registrationFormId);
  if (!id) return null;

  const rawSections =
    pickArray(value, ["sections", "formSections", "registrationSections"]) ??
    (isRecord(value.data) ? pickArray(value.data, ["sections", "formSections", "registrationSections"]) : null) ??
    [];

  return {
    id,
    clubId: toNullableString(value.clubId),
    title: toNullableString(value.title),
    category: toNullableString(value.category),
    description: toNullableString(value.description),
    imageUrl: toNullableString(value.imageUrl),
    isPublished: toNullableBoolean(value.isPublished),
    displayOrder: toNullableNumber(value.displayOrder),
    sections: rawSections
      .map((section) => {
        if (!isRecord(section)) return null;
        const rawQuestions = pickArray(section, ["questions", "registrationQuestions"]) ?? [];
        return {
          id: toOptionalString(section.id) ?? toOptionalString(section.sectionId),
          title: toNullableString(section.title),
          description: toNullableString(section.description),
          displayOrder: toNullableNumber(section.displayOrder),
          userFields: (pickArray(section, ["userFields"]) ?? []).filter(isString),
          questions: rawQuestions
            .map((question) => {
              if (!isRecord(question)) return null;
              const rawOptions = pickArray(question, ["options", "questionOptions"]) ?? [];
              return {
                id: toOptionalString(question.id) ?? toOptionalString(question.questionId),
                title: toNullableString(question.title),
                description: toNullableString(question.description),
                questionType: toNullableString(question.questionType),
                isRequired: toNullableBoolean(question.isRequired),
                displayOrder: toNullableNumber(question.displayOrder),
                options: rawOptions
                  .map((option) => {
                    if (!isRecord(option)) return null;
                    return {
                      id: toOptionalString(option.id) ?? toOptionalString(option.optionId),
                      value: toNullableString(option.value),
                      label: toNullableString(option.label),
                      displayOrder: toNullableNumber(option.displayOrder),
                    };
                  })
                  .filter((option) => Boolean(option)),
              };
            })
            .filter((question) => Boolean(question)),
        };
      })
      .filter((section) => Boolean(section)),
    createdAt: toOptionalString(value.createdAt),
    updatedAt: toOptionalString(value.updatedAt),
  };
};

const normalizeForms = (value: unknown): ClubRegistrationFormRecord[] => {
  if (Array.isArray(value)) {
    return value.map(normalizeForm).filter((form): form is ClubRegistrationFormRecord => Boolean(form));
  }

  if (isRecord(value)) {
    const nestedArray =
      pickArray(value, ["items", "forms", "records", "results", "list", "data"]) ??
      (isRecord(value.data) ? pickArray(value.data, ["items", "forms", "records", "results", "list"]) : null);
    if (nestedArray) {
      return nestedArray.map(normalizeForm).filter((form): form is ClubRegistrationFormRecord => Boolean(form));
    }
  }

  const single = normalizeForm(value);
  return single ? [single] : [];
};

export const clubLobbyService = {
  async getLobby(clubId: string) {
    try {
      const path = endpoints.clubLobby.byClub.replace(":clubId", clubId);
      const { data } = await apiClient.get<ClubLobbyResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load lobby.");
      }
      return data;
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to load lobby."));
    }
  },
  async getForms(clubId: string) {
    try {
      const path = endpoints.clubLobby.forms.replace(":clubId", clubId);
      const { data } = await apiClient.get<ClubLobbyFormsResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load lobby forms.");
      }
      return {
        ...data,
        data: normalizeForms(data.data),
      };
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to load lobby forms."));
    }
  },
  async getFormById(clubId: string, formId: string) {
    try {
      const path = endpoints.clubLobby.formById.replace(":clubId", clubId).replace(":formId", formId);
      const { data } = await apiClient.get<ClubLobbyFormResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load lobby form details.");
      }
      return {
        ...data,
        data: normalizeForm(data.data),
      };
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to load lobby form details."));
    }
  },
  async createForm(clubId: string, payload: ClubRegistrationFormUpsertRequest) {
    try {
      const path = endpoints.clubLobby.forms.replace(":clubId", clubId);
      const { data } = await apiClient.post<ClubLobbyFormMutationResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create lobby form.");
      }
      return {
        ...data,
        data: normalizeForm(data.data),
      };
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to create lobby form."));
    }
  },
  async updateForm(clubId: string, formId: string, payload: ClubRegistrationFormUpsertRequest) {
    try {
      const path = endpoints.clubLobby.formById.replace(":clubId", clubId).replace(":formId", formId);
      const { data } = await apiClient.put<ClubLobbyFormMutationResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update lobby form.");
      }
      return {
        ...data,
        data: normalizeForm(data.data),
      };
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to update lobby form."));
    }
  },
  async deleteForm(clubId: string, formId: string) {
    try {
      const path = endpoints.clubLobby.formById.replace(":clubId", clubId).replace(":formId", formId);
      const { data } = await apiClient.delete<ClubLobbyDeleteFormResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete lobby form.");
      }
      return data;
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to delete lobby form."));
    }
  },
  async submitForm(clubId: string, formId: string, payload: SubmitClubRegistrationFormRequest) {
    try {
      const path = endpoints.clubLobby.submissionsByForm.replace(":clubId", clubId).replace(":formId", formId);
      const { data } = await apiClient.post<ClubLobbySubmitFormResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to submit form.");
      }
      return data;
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to submit form."));
    }
  },
  async getMySubmission(clubId: string, formId: string) {
    try {
      const path = endpoints.clubLobby.mySubmissionByForm.replace(":clubId", clubId).replace(":formId", formId);
      const { data } = await apiClient.get<ClubLobbyMySubmissionResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load your submission.");
      }
      return data;
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to load your submission."));
    }
  },
  async getSubmissions(clubId: string, formId: string) {
    try {
      const path = endpoints.clubLobby.submissionsByForm.replace(":clubId", clubId).replace(":formId", formId);
      const { data } = await apiClient.get<ClubLobbySubmissionsResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to load form submissions.");
      }
      return data;
    } catch (error) {
      throw new Error(getLobbyApiErrorMessage(error, "Failed to load form submissions."));
    }
  },
};
