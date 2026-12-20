"use client";

import { useState } from "react";
import { formatTime } from "@/lib/exam-machine";
import type { CueCard, Stage } from "@/lib/types";
import { cn } from "./ui";

// 2-qism Cue Card kartochkasi: tayyorlanish taymeri va eslatmalar maydoni
export function CueCardView({
  card,
  stage,
  timeLeft,
  total,
  onSkipPrep,
}: {
  card: CueCard;
  stage: Stage;
  timeLeft: number;
  total: number;
  onSkipPrep: () => void;
}) {
  const [notes, setNotes] = useState("");
  const prep = stage === "PART_2_PREP";
  const pct = Math.max(0, Math.min(100, (timeLeft / total) * 100));

  return (
    <div className="fade-up mx-auto w-full max-w-3xl px-4">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex items-center justify-between border-b border-line px-4 py-2 text-xs text-muted">
          <span className="font-medium uppercase tracking-wide">Cue Card · 2-qism</span>
          <span className={cn("tabular-nums font-semibold", timeLeft < 15 ? "text-danger" : "text-ink")}>
            {prep ? "Tayyorlanish" : "Gapirish"}: {formatTime(timeLeft)}
          </span>
        </div>
        <div className="h-1 bg-surface-2">
          <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[1fr_220px]" lang="en">
          <div>
            <p className="font-serif text-lg">{card.topic}</p>
            <p className="mt-2 text-sm text-muted">You should say:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[15px]">
              {card.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p className="mt-1 text-[15px]">{card.closing}</p>
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-xs text-muted" lang="uz">
              Qoralama eslatmalar
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Kalit so'zlar..."
              className="min-h-24 flex-1 resize-none rounded-lg border border-line bg-bg p-2 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>
        {prep && (
          <div className="flex items-center justify-between border-t border-line px-4 py-2" lang="uz">
            <span className="text-xs text-muted">1 daqiqa tayyorlaning, keyin 2 daqiqagacha gapiring.</span>
            <button onClick={onSkipPrep} className="rounded-lg bg-accent px-3 py-1.5 text-sm text-white hover:opacity-90">
              Tayyorman — boshlash
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
