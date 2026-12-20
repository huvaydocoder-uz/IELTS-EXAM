"use client";

import { BarChart3, Crown, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/lib/auth/client";
import type { PublicUser } from "@/lib/auth/roles";
import { useI18n } from "@/lib/i18n/client";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { Quota } from "./ExamApp";
import { ThemeToggle, cn } from "./ui";

// Chap panel pastidagi foydalanuvchi kartasi: ism, rollar, limit, admin/menejer havolalari, chiqish
export function UserMenu({ user, quota }: { user: PublicUser; quota: Quota | null }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const initials = (user.name || user.email).slice(0, 2).toUpperCase();
  const extraRoles = user.rights.filter((r) => r !== "USER");

  return (
    <div ref={ref} className="relative border-t border-line px-2 py-2">
      {open && (
        <div className="fade-up absolute bottom-full left-2 right-2 mb-2 overflow-hidden rounded-xl border border-line bg-bg py-1 text-sm shadow-lg">
          <div className="border-b border-line px-3 py-2">
            <div className="truncate text-xs text-muted">{user.email}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {user.rights.map((r) => (
                <span key={r} className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px]">
                  {t(`role.${r}`)}
                </span>
              ))}
            </div>
            {quota && (
              <div className="mt-2 text-xs text-muted">
                {quota.limit === null ? t("user.unlimited") : t("user.leftToday", { left: quota.left ?? 0, limit: quota.limit })}
              </div>
            )}
          </div>
          {user.isAdmin && (
            <MenuLink href="/admin" icon={<ShieldCheck size={16} />} label={t("user.adminPanel")} />
          )}
          {user.isManager && <MenuLink href="/manager" icon={<BarChart3 size={16} />} label={t("user.stats")} />}
          {!user.isPremium && <MenuLink href="/plans" icon={<Crown size={16} />} label={t("user.premium")} />}
          <button
            onClick={() => void logout()}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-danger hover:bg-surface-2"
          >
            <LogOut size={16} /> {t("auth.logout")}
          </button>
        </div>
      )}
      <div className="flex items-center gap-1">
        <button
          onClick={() => setOpen((v) => !v)}
          className={cn("flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-surface-2", open && "bg-surface-2")}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{user.name || user.email.split("@")[0]}</span>
            <span className="block truncate text-xs text-muted">
              {extraRoles.length ? extraRoles.map((r) => t(`role.${r}`)).join(", ") : t("user.freePlan")}
            </span>
          </span>
        </button>
        <LanguageSwitcher compact up />
        <ThemeToggle />
      </div>
    </div>
  );
}

function MenuLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 px-3 py-2 hover:bg-surface-2">
      <span className="text-muted">{icon}</span>
      {label}
    </Link>
  );
}
