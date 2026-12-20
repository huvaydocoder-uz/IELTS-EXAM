"use client";

import { ArrowUp, LoaderCircle, Mic, Pause, Play, RotateCcw, Square, Volume2, VolumeX } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { formatTime } from "@/lib/exam-machine";
import type { useRecorder } from "@/hooks/useRecorder";
import { cn } from "./ui";

type Recorder = ReturnType<typeof useRecorder>;

// Claude uslubidagi yozuv maydoni: matn + mikrofon, yozish paytida ovoz to'lqini
export function Composer({
  recorder,
  disabled,
  busyLabel,
  placeholder,
  onSendText,
  onStopAndSend,
  autoPlay,
  onToggleAutoPlay,
  limitSeconds,
}: {
  recorder: Recorder;
  disabled: boolean;
  busyLabel: string | null;
  placeholder: string;
  onSendText: (text: string) => Promise<void> | void;
  onStopAndSend: () => void;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
  limitSeconds: number | null;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const recording = recorder.status === "recording" || recorder.status === "paused";
  const micBlocked = recorder.status === "denied" || recorder.status === "unsupported";

  const send = async () => {
    const value = text.trim();
    if (!value || disabled) return;
    setText("");
    try {
      await onSendText(value);
    } catch {
      setText(value); // xatoda matnni qaytaramiz
    }
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-4">
      {recorder.error && <p className="mb-2 text-center text-xs text-warn">{recorder.error.startsWith("rec.") ? t(recorder.error as MessageKey) : recorder.error}</p>}
      <div
        className={cn(
          "rounded-2xl border bg-surface shadow-sm transition focus-within:border-muted",
          recording ? "border-accent" : "border-line",
        )}
      >
        {recording ? (
          <div className="flex items-center gap-3 px-4 py-4">
            <span className={cn("h-2.5 w-2.5 rounded-full", recorder.status === "recording" ? "bg-danger animate-pulse" : "bg-muted")} />
            <div className="flex h-10 flex-1 items-center gap-[3px]" aria-label={t("cmp.waveform")}>
              {recorder.levels.map((l, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-full bg-accent transition-[height] duration-75"
                  style={{ height: `${Math.max(8, l * 100)}%`, opacity: 0.35 + l * 0.65 }}
                />
              ))}
            </div>
            <span className="w-24 text-right text-sm tabular-nums text-muted">
              {formatTime(recorder.elapsed)}
              {limitSeconds ? ` / ${formatTime(limitSeconds)}` : ""}
            </span>
          </div>
        ) : (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            rows={2}
            disabled={disabled}
            placeholder={busyLabel ?? placeholder}
            className="block max-h-48 w-full resize-none bg-transparent px-4 pt-3 text-[15px] outline-none placeholder:text-muted disabled:opacity-60"
            lang="en"
          />
        )}

        <div className="flex items-center justify-between px-2 pb-2">
          <button
            type="button"
            onClick={onToggleAutoPlay}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-surface-2"
            title={t("cmp.autoPlayTitle")}
          >
            {autoPlay ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {autoPlay ? t("cmp.autoOn") : t("cmp.autoOff")}
          </button>

          <div className="flex items-center gap-1.5">
            {busyLabel && (
              <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-muted">
                <LoaderCircle size={14} className="animate-spin" /> {busyLabel}
              </span>
            )}
            {recording ? (
              <>
                <button
                  onClick={recorder.cancel}
                  title={t("cmp.rerecord")}
                  className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm text-muted hover:bg-surface-2"
                >
                  <RotateCcw size={15} /> <span className="hidden sm:inline">{t("cmp.again")}</span>
                </button>
                {recorder.status === "recording" ? (
                  <button onClick={recorder.pause} title={t("cmp.pause")} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2">
                    <Pause size={16} />
                  </button>
                ) : (
                  <button onClick={recorder.resume} title={t("cmp.resume")} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2">
                    <Play size={16} />
                  </button>
                )}
                <button
                  onClick={onStopAndSend}
                  title={t("cmp.stopSend")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-medium text-white hover:opacity-90"
                >
                  <Square size={13} fill="currentColor" /> {t("cmp.send")}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => void recorder.start()}
                  disabled={disabled || micBlocked}
                  title={micBlocked ? t("cmp.noMic") : t("cmp.speak")}
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink hover:bg-surface-2 disabled:opacity-40",
                    !disabled && !micBlocked && "recording-pulse",
                  )}
                >
                  <Mic size={17} />
                </button>
                <button
                  onClick={() => void send()}
                  disabled={disabled || !text.trim()}
                  aria-label={t("cmp.send")}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-40"
                >
                  <ArrowUp size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted">
        {t("cmp.note")}
      </p>
    </div>
  );
}
