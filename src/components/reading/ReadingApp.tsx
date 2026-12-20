"use client";

import { ArrowLeft, BookOpen, Check, Clock, Loader2, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import type { PublicPassage, QuestionResult } from "@/lib/content/reading-bank";
import { apiErrorMessage } from "@/lib/i18n/api-error";
import { useI18n } from "@/lib/i18n/client";
import { bandKey } from "@/lib/scoring";
import { BandPill, cn } from "../ui";

interface ListItem {
  id: string;
  title: string;
  topic: string;
  minutes: number;
  questions: number;
}

interface Graded {
  band: number;
  correct: number;
  total: number;
  results: QuestionResult[];
}

const BEST_KEY = "ielts.readingBest.v1";

function readBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

async function getJson<T>(url: string, init: RequestInit | undefined, t: ReturnType<typeof useI18n>["t"]): Promise<T> {
  const res = await authFetch(url, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(apiErrorMessage(data, t, res.status));
  return data as T;
}

export function ReadingApp({ canUseAi }: { canUseAi: boolean }) {
  const { t } = useI18n();
  const [list, setList] = useState<ListItem[] | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [best, setBest] = useState<Record<string, number>>({});
  const [passage, setPassage] = useState<PublicPassage | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBest(readBest());
    getJson<{ passages: ListItem[]; aiAvailable: boolean }>("/api/reading", undefined, t)
      .then((d) => {
        setList(d.passages);
        setAiAvailable(d.aiAvailable);
      })
      .catch((e: Error) => setError(e.message));
  }, [t]);

  const open = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      const d = await getJson<{ passage: PublicPassage }>(`/api/reading?id=${encodeURIComponent(id)}`, undefined, t);
      setPassage(d.passage);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const generate = async () => {
    setBusy("ai");
    setError(null);
    try {
      const d = await getJson<{ passage: PublicPassage }>("/api/reading/generate", { method: "POST" }, t);
      setPassage(d.passage);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const onGraded = useCallback((id: string, band: number) => {
    if (id.startsWith("ai:")) return;
    const next = { ...readBest() };
    next[id] = Math.max(next[id] ?? 0, band);
    localStorage.setItem(BEST_KEY, JSON.stringify(next));
    setBest(next);
  }, []);

  if (passage) return <Test key={passage.id} passage={passage} onBack={() => setPassage(null)} onGraded={onGraded} />;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <h1 className="font-serif text-3xl">{t("rd.title")}</h1>
      <p className="mt-1 text-sm text-muted">{t("rd.subtitle")}</p>
      {error && <p className="mt-4 text-sm text-danger">{error}</p>}

      <div className="mt-6 rounded-2xl border border-accent/40 bg-accent-soft/40 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Sparkles size={18} className="text-accent" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{t("rd.ai.title")}</p>
            <p className="text-sm text-muted">{canUseAi ? (aiAvailable ? t("rd.ai.desc") : t("rd.ai.noKey")) : t("rd.ai.premium")}</p>
          </div>
          {canUseAi ? (
            <button
              onClick={generate}
              disabled={!aiAvailable || busy !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm text-white disabled:opacity-50"
            >
              {busy === "ai" ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {busy === "ai" ? t("rd.ai.generating") : t("rd.ai.button")}
            </button>
          ) : (
            <Link href="/plans" className="rounded-lg border border-accent px-3 py-1.5 text-sm text-accent">
              Premium
            </Link>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {!list && !error && <p className="text-sm text-muted">{t("common.loading")}</p>}
        {list?.map((p) => (
          <button
            key={p.id}
            onClick={() => open(p.id)}
            disabled={busy !== null}
            className="flex flex-col rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-accent disabled:opacity-60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs uppercase tracking-wide text-accent">{p.topic}</span>
              {best[p.id] !== undefined && <BandPill band={best[p.id] ?? 0} />}
            </div>
            <p className="mt-1 font-serif text-xl">{p.title}</p>
            <p className="mt-2 inline-flex items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {t("common.minutes", { n: p.minutes })}
              </span>
              <span>{t("rd.questions", { n: p.questions })}</span>
              {busy === p.id && <Loader2 size={12} className="animate-spin" />}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function Test({ passage, onBack, onGraded }: { passage: PublicPassage; onBack: () => void; onGraded: (id: string, band: number) => void }) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [left, setLeft] = useState(passage.minutes * 60);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (graded) return;
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [graded]);

  const total = passage.groups.reduce((n, g) => n + g.questions.length, 0);
  const answered = Object.values(answers).filter((v) => v.trim()).length;
  const set = (id: string, v: string) => !graded && setAnswers((a) => ({ ...a, [id]: v }));
  const resultOf = (id: string) => graded?.results.find((r) => r.id === id);

  const submit = async () => {
    if (answered < total && !confirm(t("rd.unanswered", { n: total - answered }))) return;
    setBusy(true);
    setError(null);
    try {
      const d = await getJson<Graded>(
        "/api/reading/submit",
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passageId: passage.id, answers }) },
        t,
      );
      setGraded(d);
      onGraded(passage.id, d.band);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft size={16} /> {t("rd.back")}
        </button>
        <span className="ml-auto text-sm text-muted">{t("rd.answered", { n: answered, total })}</span>
        {!graded && (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm tabular-nums",
              left <= 0 ? "bg-danger/15 text-danger" : left < 180 ? "bg-warn/15 text-warn" : "bg-surface-2",
            )}
          >
            <Clock size={14} /> {formatTime(left)}
          </span>
        )}
      </div>

      {graded && (
        <div className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4">
          <div>
            <p className="text-sm text-muted">{t("rd.band")}</p>
            <p className="font-serif text-4xl">{graded.band.toFixed(1)}</p>
          </div>
          <div className="text-sm">
            <p className="font-medium">{t("rd.score", { correct: graded.correct, total: graded.total })}</p>
            <p className="text-muted">{t(bandKey(graded.band))}</p>
          </div>
          <button onClick={onBack} className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm text-white">
            {t("rd.another")}
          </button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
          <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wide text-accent">
            <BookOpen size={13} /> {passage.topic}
          </p>
          <h1 className="mt-1 font-serif text-2xl">{passage.title}</h1>
          <div className="mt-4 space-y-3 leading-relaxed">
            {passage.paragraphs.map((p, i) => (
              <p key={i}>
                <span className="mr-2 font-semibold text-accent">{String.fromCharCode(65 + i)}</span>
                {p}
              </p>
            ))}
          </div>
        </article>

        <div className="space-y-4">
          {passage.groups.map((g, gi) => (
            <section key={gi} className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-sm italic text-muted">{g.instructions}</p>
              <ol className="mt-3 space-y-4">
                {g.questions.map((q) => {
                  const r = resultOf(q.id);
                  const value = answers[q.id] ?? "";
                  return (
                    <li key={q.id} className={cn("rounded-lg p-2", r && (r.correct ? "bg-ok/10" : "bg-danger/10"))}>
                      <p className="text-sm">
                        <span className="mr-1.5 font-semibold">{q.id.slice(1)}.</span>
                        {q.text}
                      </p>
                      {g.type === "tfng" && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {["TRUE", "FALSE", "NOT GIVEN"].map((opt) => (
                            <button
                              key={opt}
                              onClick={() => set(q.id, opt)}
                              className={cn(
                                "rounded-md border px-2.5 py-1 text-xs",
                                value === opt ? "border-accent bg-accent text-white" : "border-line hover:bg-surface-2",
                              )}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                      {g.type === "mcq" && (
                        <div className="mt-2 space-y-1">
                          {q.options?.map((opt) => {
                            const letter = opt.charAt(0);
                            return (
                              <label key={opt} className="flex cursor-pointer items-start gap-2 text-sm">
                                <input type="radio" name={q.id} checked={value === letter} onChange={() => set(q.id, letter)} className="mt-1 accent-[var(--accent)]" />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                      {g.type === "gap" && (
                        <input
                          value={value}
                          onChange={(e) => set(q.id, e.target.value)}
                          readOnly={Boolean(graded)}
                          maxLength={60}
                          className="mt-2 w-full max-w-xs rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm outline-none focus:border-accent"
                        />
                      )}
                      {r && (
                        <p className={cn("mt-1.5 inline-flex items-center gap-1 text-xs", r.correct ? "text-ok" : "text-danger")}>
                          {r.correct ? <Check size={13} /> : <X size={13} />}
                          {r.correct ? t("rd.correct") : t("rd.correctAnswer", { answer: r.answer })}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          {error && <p className="text-sm text-danger">{error}</p>}
          {!graded && (
            <button
              onClick={submit}
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm text-white disabled:opacity-50"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {t("rd.submit")}
            </button>
          )}
          {left <= 0 && !graded && <p className="text-center text-sm text-danger">{t("rd.timeUp")}</p>}
        </div>
      </div>
    </div>
  );
}
