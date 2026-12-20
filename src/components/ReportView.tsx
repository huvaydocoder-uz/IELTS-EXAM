"use client";

import { ChevronDown, FileJson, FileText, Printer, RotateCcw } from "lucide-react";
import { useState } from "react";
import { getExaminer } from "@/lib/examiners";
import { useI18n } from "@/lib/i18n/client";
import { downloadFile, reportFilename, reportToMarkdown } from "@/lib/report-export";
import { CRITERIA, bandKey } from "@/lib/scoring";
import type { FinalReport } from "@/lib/types";
import { BandPill, cn } from "./ui";

// Yakuniy hisobot: umumiy band, 4 mezon, o'zbekcha aralashuv, javoblar tahlili va Band 8+ namunalar
export function ReportView({ report, onNew }: { report: FinalReport; onNew: () => void }) {
  const { t, locale } = useI18n();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const ex = getExaminer(report.examinerId);

  return (
    <div id="print-report" className="fade-up mx-auto w-full max-w-3xl px-4 pb-8">
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">{t("rep.title")}</p>
            <div className="mt-1 flex items-end gap-3">
              <span className="font-serif text-6xl tabular-nums text-accent">{report.overall.toFixed(1)}</span>
              <span className="pb-2 text-sm text-muted">{t(bandKey(report.overall))}</span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {ex.name} · {new Date(report.createdAt).toLocaleString(locale)}
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <ActionBtn
              onClick={() => downloadFile(JSON.stringify(report, null, 2), reportFilename(report, "json"), "application/json")}
              icon={<FileJson size={15} />}
              label="JSON"
            />
            <ActionBtn
              onClick={() => downloadFile(reportToMarkdown(report, t, locale), reportFilename(report, "md"), "text/markdown")}
              icon={<FileText size={15} />}
              label="Markdown"
            />
            <ActionBtn onClick={() => window.print()} icon={<Printer size={15} />} label={t("rep.print")} />
            <ActionBtn onClick={onNew} icon={<RotateCcw size={15} />} label={t("sp.newExam")} accent />
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {CRITERIA.map((c) => (
            <div key={c.key} className="rounded-xl border border-line bg-bg p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{t(`crit.${c.key}`)}</div>
                  <div className="text-xs text-muted">{c.en}</div>
                </div>
                <span className="font-serif text-2xl tabular-nums">{report.criteria[c.key].toFixed(1)}</span>
              </div>
              <p className="mt-2 text-xs text-muted">{report.criteriaComments[c.key]}</p>
            </div>
          ))}
        </div>

        <div className={cn("mt-4 rounded-xl border p-3 text-sm", report.uzbekMixing.count ? "border-warn/40 bg-warn/10" : "border-line")}>
          <div className="font-medium">
            {t("rep.uzMixing", { n: report.uzbekMixing.count })}
          </div>
          {report.uzbekMixing.note && <p className="mt-1 text-xs">{report.uzbekMixing.note}</p>}
          {report.uzbekMixing.fragments.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {report.uzbekMixing.fragments.map((f) => (
                <code key={f} className="rounded bg-surface px-1.5 py-0.5 text-xs">
                  {f}
                </code>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ListBox title={t("rep.strengths")} items={report.strengths} tone="ok" />
          <ListBox title={t("rep.improve")} items={report.improvements} tone="warn" />
        </div>
      </div>

      <h3 className="mb-2 mt-6 font-serif text-xl">{t("rep.answers")}</h3>
      <div className="space-y-2">
        {report.answers.map((a, i) => {
          const open = openIdx === i;
          return (
            <div key={i} className="rounded-xl border border-line bg-surface">
              <button
                onClick={() => setOpenIdx(open ? null : i)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <span className="text-xs text-muted">{t(`stage.${a.stage}`)}</span>
                <span className="flex-1 truncate text-sm" lang="en">
                  {a.question}
                </span>
                <BandPill band={a.band} />
                <ChevronDown size={16} className={cn("text-muted transition", open && "rotate-180")} />
              </button>
              {(
                <div className={cn("space-y-3 border-t border-line px-4 py-3 text-sm", !open && "hidden print:block")}>
                  <div>
                    <div className="text-xs font-medium text-muted">{t("rep.yourAnswer")}</div>
                    <p lang="en">{a.answer}</p>
                  </div>
                  {a.analysis && (
                    <div>
                      <div className="text-xs font-medium text-muted">{t("rep.analysis")}</div>
                      <p>{a.analysis}</p>
                    </div>
                  )}
                  {a.modelAnswer && (
                    <div className="rounded-lg border-l-4 border-accent bg-accent-soft/50 p-3">
                      <div className="text-xs font-medium text-accent">{t("rep.model")}</div>
                      <p className="mt-1 whitespace-pre-line font-serif" lang="en">
                        {a.modelAnswer}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActionBtn({ onClick, icon, label, accent }: { onClick: () => void; icon: React.ReactNode; label: string; accent?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm",
        accent ? "bg-accent text-white hover:opacity-90" : "border border-line hover:bg-surface-2",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function ListBox({ title, items, tone }: { title: string; items: string[]; tone: "ok" | "warn" }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <div className={cn("mb-1 text-sm font-medium", tone === "ok" ? "text-ok" : "text-warn")}>{title}</div>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  );
}
