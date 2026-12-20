"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { LANG_COOKIE, langInfo, type Lang } from "./config";
import { createT, type TFunction } from "./translate";

interface I18nValue {
  lang: Lang;
  locale: string;
  t: TFunction;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const setLang = useCallback((next: Lang) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    window.location.reload(); // server sahifalari ham yangi tilda chizilishi uchun
  }, []);
  const value = useMemo(() => ({ lang, locale: langInfo(lang).locale, t: createT(lang), setLang }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n faqat I18nProvider ichida ishlaydi");
  return ctx;
}
