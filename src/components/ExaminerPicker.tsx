"use client";

import { Check, Play, X } from "lucide-react";
import { Shuffle } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { EXAMINERS, randomExaminer } from "@/lib/examiners";
import type { Examiner } from "@/lib/types";
import { Avatar, IconButton, cn } from "./ui";

// Imtihon oluvchini tanlash oynasi (ayol va erkak guruhlari)
export function ExaminerPicker({
  open,
  selectedId,
  onSelect,
  onClose,
  onPreview,
  onStart,
}: {
  open: boolean;
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
  onPreview: (e: Examiner) => void;
  onStart?: () => void;
}) {
  const { t } = useI18n();
  if (!open) return null;
  const groups: { title: string; list: Examiner[] }[] = [
    { title: t("examiner.female"), list: EXAMINERS.filter((e) => e.gender === "female") },
    { title: t("examiner.male"), list: EXAMINERS.filter((e) => e.gender === "male") },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={t("examiner.pick")}
        className="fade-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-line bg-bg p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="font-serif text-2xl">{t("examiner.pick")}</h2>
            <p className="mt-1 text-sm text-muted">{t("examiner.pickHint", { n: EXAMINERS.length })}</p>
            <button
              type="button"
              onClick={() => onSelect(randomExaminer().id)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-surface-2"
            >
              <Shuffle size={13} /> {t("examiner.random")}
            </button>
          </div>
          <IconButton onClick={onClose} aria-label={t("common.close")}>
            <X size={18} />
          </IconButton>
        </div>

        {groups.map((g) => (
          <section key={g.title} className="mb-4">
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">{g.title}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {g.list.map((ex) => {
                const active = ex.id === selectedId;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onSelect(ex.id)}
                    className={cn(
                      "group relative flex gap-3 rounded-xl border p-3 text-left transition",
                      active ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-muted",
                    )}
                  >
                    <Avatar examiner={ex} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{ex.name}</span>
                        {active && <Check size={16} className="text-accent" />}
                      </div>
                      <div className="text-xs text-muted">
                        {t(`ex.${ex.id}.accent` as MessageKey)} · {t(`examiner.${ex.strictness}`)}
                      </div>
                      <p className="mt-1 text-sm">{t(`ex.${ex.id}.desc` as MessageKey)}</p>
                    </div>
                    <span
                      role="button"
                      tabIndex={0}
                      title={t("examiner.preview")}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreview(ex);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && onPreview(ex)}
                      className="absolute right-2 top-2 rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
                    >
                      <Play size={14} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-muted hover:bg-surface-2">
            {t("common.close")}
          </button>
          {onStart && (
            <button onClick={onStart} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              {t("sp.start")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
