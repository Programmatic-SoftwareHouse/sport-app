import axios from "axios";

type ApiErrorPayload = {
  message?: string | null;
  errors?: Array<{ message?: string | null }> | null;
};

/**
 * Prefer detailed `errors[].message` (e.g. validation), then top-level `message`, then fallback.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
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
    if (typeof msg === "string" && msg.trim()) return msg.trim();
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
