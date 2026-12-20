"use client";

import { AlertTriangle, Mic, Keyboard, Volume2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { ChatMessage, Examiner } from "@/lib/types";
import { Avatar, BandPill } from "./ui";

// Suhbat tarixi: imtihon oluvchi (chapda, avatar bilan) va nomzod (o'ngda, pufakchada)
export function ChatMessages({
  messages,
  examiner,
  speakingText,
  charIndex,
  speaking,
  onReplay,
  showFeedback,
  loading,
}: {
  messages: ChatMessage[];
  examiner: Examiner;
  speakingText: string;
  charIndex: number;
  speaking: boolean;
  onReplay: (text: string) => void;
  showFeedback: boolean;
  loading: boolean;
}) {
  const { t } = useI18n();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // scrollIntoView yangi brauzerlarda Promise qaytaradi — effektdan qaytarmaslik kerak
    void endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  let lastStage = "";
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6">
      {messages.map((m) => {
        const stageDivider = m.stage !== lastStage && m.role === "examiner" ? m.stage : null;
        if (m.role === "examiner") lastStage = m.stage;
        return (
          <div key={m.id}>
            {stageDivider && stageDivider !== "IDLE" && (
              <div className="my-4 flex items-center gap-3 text-xs uppercase tracking-wide text-muted">
                <div className="h-px flex-1 bg-line" />
                {t(`stage.${stageDivider}` as "stage.IDLE")}
                <div className="h-px flex-1 bg-line" />
              </div>
            )}
            {m.role === "examiner" ? (
              <div className="fade-up flex gap-3">
                <Avatar examiner={examiner} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2 text-xs text-muted">
                    <span className="font-medium text-ink">{examiner.name}</span>
                    <button onClick={() => onReplay(m.text)} className="rounded p-0.5 hover:text-ink" title={t("chat.replay")}>
                      <Volume2 size={13} />
                    </button>
                  </div>
                  <p className="font-serif text-[17px] leading-relaxed" lang="en">
                    {speaking && speakingText === m.text ? (
                      <>
                        <span>{m.text.slice(0, charIndex)}</span>
                        <span className="text-muted/60">{m.text.slice(charIndex)}</span>
                      </>
                    ) : (
                      m.text
                    )}
                  </p>
                </div>
              </div>
            ) : m.role === "candidate" ? (
              <div className="fade-up flex flex-col items-end">
                <div className="max-w-[85%] rounded-2xl bg-surface-2 px-4 py-2.5 text-[15px] leading-relaxed">{m.text}</div>
                <div className="mt-1 flex flex-wrap items-center justify-end gap-2 text-xs text-muted">
                  {m.meta?.source === "voice" ? <Mic size={12} /> : <Keyboard size={12} />}
                  {m.meta?.languageDetected && <span>{t("chat.lang", { lang: m.meta.languageDetected })}</span>}
                  {m.meta?.uzbekMixing && (
                    <span className="inline-flex items-center gap-1 text-warn">
                      <AlertTriangle size={12} /> {t("chat.uzMixed")}
                    </span>
                  )}
                  {showFeedback && m.feedback && <BandPill band={m.feedback.band} />}
                </div>
                {showFeedback && m.feedback && (
                  <div className="mt-1 max-w-[85%] rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted">
                    {m.feedback.comment}
                    {m.feedback.uzbekMixingNote && <div className="mt-1 text-warn">{m.feedback.uzbekMixingNote}</div>}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-xs text-muted">{m.text}</div>
            )}
          </div>
        );
      })}
      {loading && (
        <div className="flex gap-3">
          <Avatar examiner={examiner} size={30} />
          <div className="flex items-center gap-1 pt-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
