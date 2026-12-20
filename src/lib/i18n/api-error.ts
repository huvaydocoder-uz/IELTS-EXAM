import { messages, type MessageKey } from "./messages";
import type { TFunction } from "./translate";

/** Server javobidagi xatoni joriy tilga o'girish: ma'lum `code` bo'lsa tarjima, aks holda server matni */
export function apiErrorMessage(
  data: { error?: string; code?: string; quota?: { limit?: number | null } } | null | undefined,
  t: TFunction,
  status?: number,
): string {
  const key = `error.code.${data?.code ?? ""}` as MessageKey;
  if (data?.code && key in messages) return t(key, { limit: data.quota?.limit ?? "" });
  return data?.error ?? t("common.serverError", { status: status ?? "?" });
}

export class ApiError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
