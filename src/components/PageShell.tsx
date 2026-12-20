import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ui";

// Ichki sahifalar (admin, menejer, rejalar) uchun umumiy ramka
export async function PageShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const t = await getT();
  return (
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft size={16} /> {t("common.backToExam")}
        </Link>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
      <h1 className="mt-4 font-serif text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}
