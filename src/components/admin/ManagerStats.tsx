"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import { getExaminer } from "@/lib/examiners";
import { CRITERIA } from "@/lib/scoring";
import { useI18n } from "@/lib/i18n/client";
import { BandPill } from "../ui";

type Stats = {
  totals: { users: number; sessions: number; completed: number; writing?: number; reading?: number };
  averages: Record<"overall" | "fluency" | "lexical" | "grammar" | "pronunciation", number | null>;
  recent: {
    id: string;
    createdAt: string;
    overall: number;
    fluency: number;
    lexical: number;
    grammar: number;
    pronunciation: number;
    examinerId: string;
    user: { email: string; name: string | null } | null;
  }[];
};

export function ManagerStats() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authFetch("/api/manager/stats")
      .then(async (r) => {
        const d = (await r.json()) as Stats & { error?: string };
        if (!r.ok) throw new Error(d.error ?? t("mgr.failed"));
        setData(d);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>;
  if (!data) return <LoaderCircle className="animate-spin text-muted" />;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label={t("mgr.users")} value={data.totals.users} />
        <Tile label={t("mgr.started")} value={data.totals.sessions} />
        <Tile label={t("mgr.completed")} value={data.totals.completed} />
        <Tile label={t("mgr.avg")} value={data.averages.overall?.toFixed(1) ?? "—"} />
        <Tile label={t("mgr.writing")} value={data.totals.writing ?? 0} />
        <Tile label={t("mgr.reading")} value={data.totals.reading ?? 0} />
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {CRITERIA.map((c) => (
          <div key={c.key} className="rounded-xl border border-line bg-surface p-3">
            <div className="text-xs text-muted">{t(`crit.${c.key}`)}</div>
            <div className="mt-1 font-serif text-2xl tabular-nums">{data.averages[c.key]?.toFixed(1) ?? "—"}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium">{t("mgr.date")}</th>
              <th className="px-4 py-2.5 font-medium">{t("admin.user")}</th>
              <th className="px-4 py-2.5 font-medium">{t("examiner.label")}</th>
              <th className="px-4 py-2.5 text-right font-medium">FC</th>
              <th className="px-4 py-2.5 text-right font-medium">LR</th>
              <th className="px-4 py-2.5 text-right font-medium">GRA</th>
              <th className="px-4 py-2.5 text-right font-medium">P</th>
              <th className="px-4 py-2.5 text-right font-medium">{t("mgr.overall")}</th>
            </tr>
          </thead>
          <tbody>
            {data.recent.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="px-4 py-2.5 text-xs text-muted">{new Date(r.createdAt).toLocaleString(locale)}</td>
                <td className="px-4 py-2.5">{r.user ? r.user.name || r.user.email : "—"}</td>
                <td className="px-4 py-2.5 text-muted">{getExaminer(r.examinerId).name}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{r.fluency.toFixed(1)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{r.lexical.toFixed(1)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{r.grammar.toFixed(1)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{r.pronunciation.toFixed(1)}</td>
                <td className="px-4 py-2.5 text-right">
                  <BandPill band={r.overall} />
                </td>
              </tr>
            ))}
            {data.recent.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-muted">
                  {t("mgr.empty")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 font-serif text-3xl tabular-nums">{value}</div>
    </div>
  );
}
