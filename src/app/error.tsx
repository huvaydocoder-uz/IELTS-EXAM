"use client";

import { useI18n } from "@/lib/i18n/client";

// Marshrut darajasidagi xato chegarasi
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
        <h2 className="font-serif text-xl">{t("error.page")}</h2>
        <p className="mt-2 text-sm text-muted">{error.message}</p>
        <button onClick={reset} className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm text-white hover:opacity-90">
          {t("common.retry")}
        </button>
      </div>
    </div>
  );
}
