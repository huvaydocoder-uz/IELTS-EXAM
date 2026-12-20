import { ArrowLeft } from "lucide-react";
import Link from "next/link";

// Ichki sahifalar (admin, menejer, rejalar) uchun umumiy ramka
export function PageShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-4 py-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> Imtihonga qaytish
      </Link>
      <h1 className="mt-4 font-serif text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}
