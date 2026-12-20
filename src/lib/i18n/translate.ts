import type { Lang } from "./config";
import { messages, type MessageKey } from "./messages";

export type TFunction = (key: MessageKey, vars?: Record<string, string | number>) => string;

/** Tarjima funksiyasini yaratish. {name} ko'rinishidagi o'zgaruvchilar almashtiriladi. */
export function createT(lang: Lang): TFunction {
  return (key, vars) => {
    const entry = messages[key] as Record<Lang, string> | undefined;
    let text = entry?.[lang] ?? entry?.uz ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
    return text;
  };
}
