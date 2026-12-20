"use client";

import { ArrowLeft, BarChart3, Clock, FileText, Loader2, RefreshCw, Send, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import { randomWritingPrompt, TASK_RULES, type WritingPrompt } from "@/lib/content/writing-bank";
import { apiErrorMessage } from "@/lib/i18n/api-error";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { bandKey } from "@/lib/scoring";
import { countWords, type WritingReport } from "@/lib/writing";
import { BandPill, cn } from "../ui";
import { ChartView } from "./ChartView";

const RECENT_KEY = "ielts.recentWriting.v1";
const draftKey = (id: string) => `ielts.writingDraft.${id}`;

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type Phase = { kind: "choose" } | { kind: "write"; prompt: WritingPrompt } | { kind: "result"; prompt: WritingPrompt; text: string; report: WritingReport };

export function WritingApp() {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>({ kind: "choose" });

  const start = useCallback((task: 1 | 2) => {
    const recent = readRecent();
    const prompt = randomWritingPrompt(task, recent);
    localStorage.setItem(RECENT_KEY, JSON.stringify([prompt.id, ...recent.filter((r) => r !== prompt.id)].slice(0, 10)));
    setPhase({ kind: "write", prompt });
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      {phase.kind === "choose" && (
        <>
          <h1 className="font-serif text-3xl">{t("wr.title")}</h1>
          <p className="mt-1 text-sm text-muted">{t("wr.subtitle")}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {([1, 2] as const).map((task) => (
              <button
                key={task}
                onClick={() => start(task)}
                className="group flex flex-col items-start rounded-2xl border border-line bg-surface p-5 text-left transition hover:border-accent"
              >
                <div className="flex items-center gap-2 text-accent">
                  {task === 1 ? <BarChart3 size={20} /> : <FileText size={20} />}
                  <span className="font-serif text-2xl text-ink">{t(task === 1 ? "wr.task1" : "wr.task2")}</span>
                </div>
                <p className="mt-2 text-sm">{t(task === 1 ? "wr.task1.desc" : "wr.task2.desc")}</p>
                <p className="mt-3 text-xs text-muted">
                  {t("wr.rules", { minutes: TASK_RULES[task].minutes, words: TASK_RULES[task].minWords })}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-sm text-white group-hover:opacity-90">
                  {t("common.start")}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {phase.kind === "write" && (
        <Editor
          key={phase.prompt.id}
          prompt={phase.prompt}
          onBack={() => setPhase({ kind: "choose" })}
          onNewPrompt={() => start(phase.prompt.task)}
          onDone={(text, report) => setPhase({ kind: "result", prompt: phase.prompt, text, report })}
        />
      )}
      {phase.kind === "result" && (
        <Result
          prompt={phase.prompt}
          text={phase.text}
          report={phase.report}
          onAgain={() => start(phase.prompt.task)}
          onBack={() => setPhase({ kind: "choose" })}
        />
      )}
    </div>
  );
}

function PromptPanel({ prompt }: { prompt: WritingPrompt }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-line bg-surface p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-accent">
          {t(prompt.task === 1 ? "wr.task1" : "wr.task2")} · {t("wr.rules", { minutes: TASK_RULES[prompt.task].minutes, words: TASK_RULES[prompt.task].minWords })}
        </p>
        <p className="mt-2 leading-relaxed">{prompt.prompt}</p>
        <p className="mt-2 text-sm italic text-muted">
          {prompt.task === 1 ? "Write at least 150 words." : "Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words."}
        </p>
      </div>
      {prompt.task === 1 && <ChartView prompt={prompt} />}
    </div>
  );
}

function Editor({
  prompt,
  onBack,
  onNewPrompt,
  onDone,
}: {
  prompt: WritingPrompt;
  onBack: () => void;
  onNewPrompt: () => void;
  onDone: (text: string, report: WritingReport) => void;
}) {
  const { t } = useI18n();
  const rules = TASK_RULES[prompt.task];
  const [text, setText] = useState("");
  const [left, setLeft] = useState<number>(rules.minutes * 60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    setText(localStorage.getItem(draftKey(prompt.id)) ?? "");
    loaded.current = true;
  }, [prompt.id]);

  useEffect(() => {
    if (!loaded.current) return;
    const id = setTimeout(() => localStorage.setItem(draftKey(prompt.id), text), 400);
    return () => clearTimeout(id);
  }, [text, prompt.id]);

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, []);

  const words = useMemo(() => countWords(text), [text]);

  const submit = async () => {
    if (words < 20) {
      setError(t("error.code.TOO_SHORT"));
      return;
    }
    if (words < rules.minWords && !confirm(t("wr.minWarn", { min: rules.minWords }))) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch("/api/writing/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promptId: prompt.id, text }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(apiErrorMessage(data, t, res.status));
      localStorage.removeItem(draftKey(prompt.id));
      onDone(text, data.report as WritingReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft size={16} /> {t("wr.back")}
        </button>
        <button onClick={onNewPrompt} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface-2">
          <RefreshCw size={14} /> {t("wr.newPrompt")}
        </button>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm tabular-nums",
            left <= 0 ? "bg-danger/15 text-danger" : left < 300 ? "bg-warn/15 text-warn" : "bg-surface-2",
          )}
          title={t("wr.timeLeft")}
        >
          <Clock size={14} /> {formatTime(left)}
        </span>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <PromptPanel prompt={prompt} />
        <div className="flex flex-col">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("wr.placeholder")}
            spellCheck={false}
            className="min-h-[420px] flex-1 resize-y rounded-xl border border-line bg-surface p-4 leading-relaxed outline-none focus:border-accent"
          />
          {left <= 0 && <p className="mt-2 text-sm text-danger">{t("wr.timeUp")}</p>}
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          <div className="mt-3 flex items-center gap-3">
            <span className={cn("whitespace-nowrap text-sm tabular-nums", words >= rules.minWords ? "text-ok" : "text-muted")}>
              {t("wr.words", { n: words, min: rules.minWords })}
            </span>
            <span className="hidden text-xs text-muted xl:inline">{t("wr.draftSaved")}</span>
            <button
              onClick={submit}
              disabled={busy || !text.trim()}
              className="ml-auto inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {busy ? t("wr.evaluating") : t("wr.submit")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Result({
  prompt,
  text,
  report,
  onAgain,
  onBack,
}: {
  prompt: WritingPrompt;
  text: string;
  report: WritingReport;
  onAgain: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const crit: { key: keyof WritingReport["criteria"]; label: MessageKey }[] = [
    { key: "task", label: prompt.task === 1 ? "wr.crit.task1" : "wr.crit.task2" },
    { key: "coherence", label: "wr.crit.coherence" },
    { key: "lexical", label: "wr.crit.lexical" },
    { key: "grammar", label: "wr.crit.grammar" },
  ];
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {t("wr.back")}
      </button>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <p className="text-sm text-muted">{t("wr.overall")}</p>
          <p className="font-serif text-5xl">{report.overall.toFixed(1)}</p>
        </div>
        <div className="text-sm">
          <p className="font-medium">{t(bandKey(report.overall))}</p>
          <p className="text-muted">
            {t(prompt.task === 1 ? "wr.task1" : "wr.task2")} · {t("wr.words", { n: report.words, min: report.minWords })}
          </p>
        </div>
        <button onClick={onAgain} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm text-white">
          <RefreshCw size={15} /> {t("wr.again")}
        </button>
      </div>
      {report.offline && <p className="rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn">{t("wr.offline")}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {crit.map((c) => (
          <div key={c.key} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{t(c.label)}</span>
              <BandPill band={report.criteria[c.key]} />
            </div>
            <p className="mt-2 text-sm text-muted">{report.comments[c.key]}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {report.strengths.length > 0 && <ListCard title={t("wr.strengths")} items={report.strengths} tone="ok" />}
        {report.improvements.length > 0 && <ListCard title={t("wr.improvements")} items={report.improvements} tone="warn" />}
      </div>

      {report.corrections.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-medium">{t("wr.corrections")}</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {report.corrections.map((c, i) => (
              <li key={i}>
                <p>
                  <span className="text-danger line-through decoration-danger/60">{c.original}</span>
                  {" → "}
                  <span className="text-ok">{c.corrected}</span>
                </p>
                <p className="mt-0.5 text-muted">{c.explanation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-medium">{t("wr.yourAnswer")}</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{text}</p>
        </section>
        {report.modelAnswer && (
          <section className="rounded-xl border border-accent/40 bg-accent-soft/40 p-4">
            <h2 className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles size={15} className="text-accent" /> {t("wr.modelAnswer")}
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{report.modelAnswer}</p>
          </section>
        )}
      </div>
      <details className="rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-sm font-medium">{t("wr.question")}</summary>
        <div className="mt-3">
          <PromptPanel prompt={prompt} />
        </div>
      </details>
    </div>
  );
}

function ListCard({ title, items, tone }: { title: string; items: string[]; tone: "ok" | "warn" }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h2 className="font-medium">{title}</h2>
      <ul className="mt-2 space-y-1.5 text-sm">
        {items.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className={tone === "ok" ? "text-ok" : "text-warn"}>{tone === "ok" ? "✓" : "•"}</span>
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
