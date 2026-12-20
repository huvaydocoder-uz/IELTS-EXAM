// Interfeys tillari. Imtihon mazmuni (savollar, javoblar) doim inglizcha qoladi.
export const LANGS = [
  { code: "uz", label: "O'zbekcha", short: "UZ", locale: "uz-UZ", aiName: "Uzbek (Latin script)" },
  { code: "en", label: "English", short: "EN", locale: "en-GB", aiName: "English" },
  { code: "ru", label: "Русский", short: "RU", locale: "ru-RU", aiName: "Russian" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];
export const DEFAULT_LANG: Lang = "uz";
export const LANG_COOKIE = "lang";

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && LANGS.some((l) => l.code === v);
}

export function langInfo(lang: Lang) {
  return LANGS.find((l) => l.code === lang)!;
}

/** API so'rovidan tilni aniqlash (cookie → Accept-Language → standart) */
export function langFromRequest(req: Request): Lang {
  const cookie = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([a-z]{2})`))?.[1];
  if (isLang(cookie)) return cookie;
  const accept = req.headers.get("accept-language")?.slice(0, 2);
  return isLang(accept) ? accept : DEFAULT_LANG;
}
