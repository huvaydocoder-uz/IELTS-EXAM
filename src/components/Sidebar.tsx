"use client";

import { Award, History, PanelLeftClose, Plus, Trash2, UserRound } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { getExaminer } from "@/lib/examiners";
import { CRITERIA, BAND_DESCRIPTORS } from "@/lib/scoring";
import type { PublicUser } from "@/lib/auth/roles";
import type { SessionSummary } from "@/lib/types";
import type { Quota } from "./ExamApp";
import { SectionNav } from "./SectionNav";
import { UserMenu } from "./UserMenu";
import { Avatar, BandPill, IconButton, cn } from "./ui";

// Chap panel: yangi imtihon, imtihon oluvchi, sessiyalar tarixi, band mezonlari
export function Sidebar({
  open,
  onClose,
  examinerId,
  sessions,
  activeId,
  onNew,
  onPickExaminer,
  onOpenSession,
  onDeleteSession,
  user,
  quota,
}: {
  user: PublicUser;
  quota: Quota | null;
  open: boolean;
  onClose: () => void;
  examinerId: string;
  sessions: SessionSummary[];
  activeId: string | null;
  onNew: () => void;
  onPickExaminer: () => void;
  onOpenSession: (s: SessionSummary) => void;
  onDeleteSession: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const [showCriteria, setShowCriteria] = useState(false);
  const examiner = getExaminer(examinerId);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={onClose} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-sidebar transition-transform md:static md:z-auto",
          open ? "translate-x-0" : "-translate-x-full md:hidden",
        )}
      >
        <div className="flex items-center justify-between px-3 py-3">
          <div className="flex items-center gap-2 pl-1">
            <span className="text-accent">✺</span>
            <span className="font-serif text-lg">{t("app.name")}</span>
          </div>
          <IconButton onClick={onClose} aria-label={t("sp.closePanel")}>
            <PanelLeftClose size={18} />
          </IconButton>
        </div>
        <SectionNav small className="mx-3 mb-2" />

        <div className="space-y-1 px-2">
          <button
            onClick={onNew}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-2"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
              <Plus size={14} />
            </span>
            {t("sp.newExam")}
          </button>
          <button
            onClick={onPickExaminer}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2"
          >
            <UserRound size={18} className="text-muted" />
            <span className="flex-1">{t("examiner.label")}</span>
            <Avatar examiner={examiner} size={22} />
          </button>
          <button
            onClick={() => setShowCriteria((v) => !v)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2"
          >
            <Award size={18} className="text-muted" />
            {t("sp.criteria")}
          </button>
          {showCriteria && (
            <div className="fade-up mx-1 space-y-2 rounded-lg border border-line bg-surface p-3 text-xs">
              {CRITERIA.map((c) => (
                <div key={c.key}>
                  <div className="font-medium">{t(`crit.${c.key}`)}</div>
                  <div className="text-muted">{t(`crit.${c.key}.hint`)}</div>
                </div>
              ))}
              <div className="border-t border-line pt-2">
                {BAND_DESCRIPTORS.map((b) => (
                  <div key={b.band} className="flex gap-2">
                    <span className="w-4 font-semibold tabular-nums">{b.band}</span>
                    <span className="text-muted">{t(`band.${b.band}` as "band.9")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 px-5 text-xs font-medium uppercase tracking-wide text-muted">
          <History size={14} /> {t("sp.history")}
        </div>
        <nav className="mt-1 flex-1 overflow-y-auto px-2 pb-2">
          {sessions.length === 0 && <p className="px-3 py-2 text-sm text-muted">{t("sp.noHistory")}</p>}
          {sessions.map((s) => (
            <div
              key={s.id}
              className={cn(
                "group flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-surface-2",
                s.id === activeId && "bg-surface-2",
              )}
            >
              <button className="min-w-0 flex-1 text-left" onClick={() => onOpenSession(s)}>
                <div className="truncate">{s.title === "IELTS Speaking imtihoni" ? t("sp.defaultTitle") : s.title}</div>
                <div className="text-xs text-muted">
                  {new Date(s.createdAt).toLocaleDateString(locale)} · {getExaminer(s.examinerId).name}
                </div>
              </button>
              {s.overall !== null && <BandPill band={s.overall} />}
              <button
                onClick={() => onDeleteSession(s.id)}
                aria-label={t("common.delete")}
                className="hidden text-muted hover:text-danger group-hover:block"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </nav>

        <UserMenu user={user} quota={quota} />
      </aside>
    </>
  );
}
