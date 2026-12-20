"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState, type ButtonHTMLAttributes } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { Examiner } from "@/lib/types";

// Kichik umumiy UI elementlari

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export function Avatar({ examiner, size = 36 }: { examiner: Examiner; size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: examiner.avatar.color, fontSize: size * 0.36 }}
      aria-hidden
    >
      {examiner.avatar.initials}
    </div>
  );
}

export function BandPill({ band, className }: { band: number; className?: string }) {
  const tone = band >= 7 ? "text-ok" : band >= 5.5 ? "text-warn" : "text-danger";
  return (
    <span className={cn("inline-flex items-center rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-semibold tabular-nums", tone, className)}>
      {band.toFixed(1)}
    </span>
  );
}

export function ThemeToggle() {
  const { t } = useI18n();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  return (
    <IconButton onClick={toggle} aria-label={t("theme.toggle")} title={dark ? t("theme.light") : t("theme.dark")}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  );
}
