"use client";

import { Activity, AlertTriangle, Gauge, Languages, PanelRightClose, Server } from "lucide-react";
import type { LiveMetrics } from "@/hooks/useExam";
import { CRITERIA, averageScores, overallBand } from "@/lib/scoring";
import type { ChatMessage, FinalReport } from "@/lib/types";
import { BandPill, IconButton, cn } from "./ui";

const LANG_UZ: Record<string, string> = {
  en: "Inglizcha",
  uz: "O'zbekcha",
  mixed: "Aralash (uz + en)",
  other: "Boshqa",
  silence: "Jimlik",
  text: "Matn (yozma)",
};

// O'ng yig'iladigan panel: jonli ko'rsatkichlar va band natijalari
export function InsightsPanel({
  open,
  onClose,
  metrics,
  messages,
  report,
  status,
  showLive,
  onToggleLive,
}: {
  open: boolean;
  onClose: () => void;
  metrics: LiveMetrics;
  messages: ChatMessage[];
  report: FinalReport | null;
  status: { gemini: boolean; database: boolean; ttsModel: string | null } | null;
  showLive: boolean;
  onToggleLive: () => void;
}) {
  if (!open) return null;
  const scored = messages.filter((m) => m.feedback).map((m) => m.feedback!.scores);
  const live = report?.criteria ?? averageScores(scored);
  const overall = report?.overall ?? (live ? overallBand(live) : null);

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-80 flex-col border-l border-line bg-sidebar lg:static lg:z-auto">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="font-serif text-lg">Ko&apos;rsatkichlar</span>
        <IconButton onClick={onClose} aria-label="Panelni yopish">
          <PanelRightClose size={18} />
        </IconButton>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4 text-sm">
        <section className="rounded-xl border border-line bg-surface p-3">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
            <Activity size={14} /> Jonli
          </h3>
          <Row icon={<Gauge size={14} />} label="STT kechikishi" value={metrics.sttLatencyMs != null ? `${metrics.sttLatencyMs} ms` : "—"} />
          <Row icon={<Gauge size={14} />} label="Javob kechikishi" value={metrics.turnLatencyMs != null ? `${metrics.turnLatencyMs} ms` : "—"} />
          <Row
            icon={<Languages size={14} />}
            label="Aniqlangan til"
            value={metrics.languageDetected ? (LANG_UZ[metrics.languageDetected] ?? metrics.languageDetected) : "—"}
          />
          {metrics.pronunciationNotes && <p className="mt-2 text-xs text-muted">🗣 {metrics.pronunciationNotes}</p>}
        </section>

        {metrics.uzbekWarnings > 0 && (
          <section className="rounded-xl border border-warn/40 bg-warn/10 p-3">
            <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold text-warn">
              <AlertTriangle size={14} /> O&apos;zbekcha aralashuv: {metrics.uzbekWarnings} marta
            </h3>
            <p className="text-xs">Lug&apos;at boyligi va ravonlik ballari pasaytiriladi.</p>
            {metrics.uzbekFragments.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {metrics.uzbekFragments.slice(0, 12).map((f) => (
                  <code key={f} className="rounded bg-surface px-1.5 py-0.5 text-xs">
                    {f}
                  </code>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="rounded-xl border border-line bg-surface p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
              {report ? "Yakuniy natija" : "Taxminiy band"}
            </h3>
            {!report && (
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted">
                <input type="checkbox" checked={showLive} onChange={onToggleLive} className="accent-[var(--accent)]" />
                har javobdan keyin
              </label>
            )}
          </div>
          {live && (report || showLive) ? (
            <>
              <div className="mb-3 flex items-end gap-2">
                <span className="font-serif text-4xl tabular-nums">{overall?.toFixed(1)}</span>
                <span className="pb-1 text-xs text-muted">umumiy band</span>
              </div>
              {CRITERIA.map((c) => (
                <div key={c.key} className="mb-2">
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{c.uz}</span>
                    <BandPill band={live[c.key]} />
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-2">
                    <div
                      className={cn("h-full rounded-full", live[c.key] >= 7 ? "bg-ok" : live[c.key] >= 5.5 ? "bg-warn" : "bg-danger")}
                      style={{ width: `${(live[c.key] / 9) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <p className="text-xs text-muted">
              {showLive ? "Birinchi baholangan javobdan keyin ko'rinadi." : "Jonli baholash yashirilgan (haqiqiy imtihondagidek)."}
            </p>
          )}
        </section>

        {status && (
          <section className="rounded-xl border border-line bg-surface p-3 text-xs">
            <h3 className="mb-2 flex items-center gap-2 font-medium uppercase tracking-wide text-muted">
              <Server size={14} /> Tizim
            </h3>
            <Row label="Gemini API" value={status.gemini ? "ulangan" : "oflayn demo"} ok={status.gemini} />
            <Row label="TTS" value={status.gemini && status.ttsModel ? "Gemini" : "brauzer"} ok={status.gemini && !!status.ttsModel} />
            <Row label="Ma'lumotlar bazasi" value={status.database ? "ulangan" : "o'chiq"} ok={status.database} />
          </section>
        )}
      </div>
    </aside>
  );
}

function Row({ icon, label, value, ok }: { icon?: React.ReactNode; label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="flex items-center gap-1.5 text-muted">
        {icon}
        {label}
      </span>
      <span className={cn("font-medium tabular-nums", ok === true && "text-ok", ok === false && "text-warn")}>{value}</span>
    </div>
  );
}
