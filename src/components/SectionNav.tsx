"use client";

import { BookOpen, Mic, PenLine } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle, cn } from "./ui";

const SECTIONS = [
  { href: "/", key: "nav.speaking", icon: Mic },
  { href: "/writing", key: "nav.writing", icon: PenLine },
  { href: "/reading", key: "nav.reading", icon: BookOpen },
] as const;

// Speaking / Writing / Reading bo'limlari orasida o'tish
export function SectionNav({ className, compact, small }: { className?: string; compact?: boolean; small?: boolean }) {
  const { t } = useI18n();
  const path = usePathname();
  return (
    <nav className={cn("flex gap-1 rounded-xl bg-surface-2 p-1", className)}>
      {SECTIONS.map(({ href, key, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 transition",
              small ? "px-1 text-xs" : "px-2.5 text-sm",
              active ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            <Icon size={small ? 13 : 15} />
            {!compact && <span>{t(key)}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

// Writing va Reading sahifalari uchun yuqori panel
export function SectionHeader() {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-accent">✺</span>
          <span className="hidden font-serif text-lg sm:inline">{t("app.name")}</span>
        </Link>
        <SectionNav className="mx-auto w-full max-w-sm" />
        <div className="flex items-center gap-1">
          <LanguageSwitcher compact />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
