"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LANGS, type Lang } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "./ui";

// Bayroqlar SVG ko'rinishida (Windows emoji bayroqlarni ko'rsatmaydi)
export function Flag({ lang, size = 18 }: { lang: Lang; size?: number }) {
  const h = Math.round(size * 0.7);
  const common = { width: size, height: h, viewBox: "0 0 30 21", className: "shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]" };
  if (lang === "uz") {
    return (
      <svg {...common} aria-hidden>
        <rect width="30" height="21" fill="#fff" />
        <rect width="30" height="6.6" fill="#1eb5e6" />
        <rect y="14.4" width="30" height="6.6" fill="#1eb53a" />
        <rect y="6.6" width="30" height="0.6" fill="#ce1126" />
        <rect y="13.8" width="30" height="0.6" fill="#ce1126" />
        <circle cx="5" cy="3.3" r="2.2" fill="#fff" />
        <circle cx="5.9" cy="3.3" r="2" fill="#1eb5e6" />
        {[9, 11, 13].map((x) => (
          <circle key={x} cx={x} cy="4.6" r="0.45" fill="#fff" />
        ))}
        {[11, 13].map((x) => (
          <circle key={x} cx={x} cy="2.9" r="0.45" fill="#fff" />
        ))}
        <circle cx="13" cy="1.3" r="0.45" fill="#fff" />
      </svg>
    );
  }
  if (lang === "ru") {
    return (
      <svg {...common} aria-hidden>
        <rect width="30" height="7" fill="#fff" />
        <rect y="7" width="30" height="7" fill="#0039a6" />
        <rect y="14" width="30" height="7" fill="#d52b1e" />
      </svg>
    );
  }
  return (
    <svg {...common} aria-hidden>
      <rect width="30" height="21" fill="#012169" />
      <path d="M0 0 30 21M30 0 0 21" stroke="#fff" strokeWidth="4" />
      <path d="M0 0 30 21M30 0 0 21" stroke="#c8102e" strokeWidth="1.6" />
      <path d="M15 0v21M0 10.5h30" stroke="#fff" strokeWidth="6" />
      <path d="M15 0v21M0 10.5h30" stroke="#c8102e" strokeWidth="3.4" />
    </svg>
  );
}

/** Til tanlagich: har bir til oldida bayroqcha */
export function LanguageSwitcher({ compact = false, up = false }: { compact?: boolean; up?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGS.find((l) => l.code === lang)!;

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t("lang.choose")}
        title={t("lang.choose")}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-muted hover:bg-surface-2 hover:text-ink"
      >
        <Flag lang={lang} />
        {!compact && <span>{current.short}</span>}
        <ChevronDown size={14} />
      </button>
      {open && (
        <div
          className={cn(
            "fade-up absolute right-0 z-50 min-w-40 overflow-hidden rounded-xl border border-line bg-bg py-1 text-sm shadow-lg",
            up ? "bottom-full mb-2" : "top-full mt-1",
          )}
        >
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => {
                setOpen(false);
                if (l.code !== lang) setLang(l.code);
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-surface-2"
            >
              <Flag lang={l.code} />
              <span className="flex-1">{l.label}</span>
              {l.code === lang && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
