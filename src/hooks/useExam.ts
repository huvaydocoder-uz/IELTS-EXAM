"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import { apiErrorMessage } from "@/lib/i18n/api-error";
import { useI18n } from "@/lib/i18n/client";
import type { TFunction } from "@/lib/i18n/translate";
import type { SpeakingPlan } from "@/lib/content/speaking-bank";
import { acceptsAnswers } from "@/lib/exam-machine";
import type { ChatMessage, CueCard, FinalReport, SessionSummary, Stage, SttMeta, TurnFeedback } from "@/lib/types";

// Imtihon orkestratori: holat mashinasi (client tomoni), API chaqiruvlari va sessiyalar tarixi.

// Har bir foydalanuvchining tarixi alohida saqlanadi (bitta brauzerda bir nechta akkaunt bo'lishi mumkin)
let STORAGE_KEY = "ielts.sessions.v1";

export interface SttResult {
  rawTranscript: string;
  languageDetected: string;
  uzbekMixing: boolean;
  uzbekFragments: string[];
  englishRatio: number;
  pronunciationBand: number;
  pronunciationNotes: string;
  latencyMs: number;
}

export interface LiveMetrics {
  sttLatencyMs: number | null;
  turnLatencyMs: number | null;
  languageDetected: string | null;
  uzbekFragments: string[];
  uzbekWarnings: number;
  pronunciationNotes: string | null;
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const emptyMetrics: LiveMetrics = {
  sttLatencyMs: null,
  turnLatencyMs: null,
  languageDetected: null,
  uzbekFragments: [],
  uzbekWarnings: 0,
  pronunciationNotes: null,
};

function loadSessions(): SessionSummary[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as SessionSummary[];
  } catch {
    return [];
  }
}

// Joriy tarjima funksiyasi (hook ichida yangilanadi) — xato xabarlarini tarjima qilish uchun
let currentT: TFunction | null = null;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await authFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(currentT ? apiErrorMessage(data as never, currentT, res.status) : (data.error ?? `HTTP ${res.status}`));
  return data;
}

const RECENT_CARDS_KEY = "ielts.recentCards.v1";

/** Yaqinda berilgan Cue Card'lar — keyingi imtihonlarda takrorlanmasligi uchun */
function recentCards(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_CARDS_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function rememberCard(id: string) {
  try {
    localStorage.setItem(RECENT_CARDS_KEY, JSON.stringify([id, ...recentCards().filter((x) => x !== id)].slice(0, 25)));
  } catch {
    /* e'tiborsiz */
  }
}

interface TurnResponse {
  sessionId: string | null;
  plan?: SpeakingPlan;
  reply: string;
  nextStage: Stage;
  askedInStage: number;
  cueCard: CueCard | null;
  feedback: TurnFeedback | null;
  offline: boolean;
  uzbekFragments: string[];
}

export function useExam(examinerId: string, userId?: string) {
  const { t } = useI18n();
  currentT = t;
  if (userId) STORAGE_KEY = `ielts.sessions.v1.${userId}`;
  const [localId, setLocalId] = useState(uid);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("IDLE");
  const [askedInStage, setAskedInStage] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cueCard, setCueCard] = useState<CueCard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [report, setReport] = useState<FinalReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [metrics, setMetrics] = useState<LiveMetrics>(emptyMetrics);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [readOnly, setReadOnly] = useState(false);
  const [sessionExaminer, setSessionExaminer] = useState(examinerId);
  const busy = useRef(false);
  const planRef = useRef<SpeakingPlan | null>(null);

  useEffect(() => {
    setSessions(loadSessions());
  }, []);

  // Sessiyani localStorage'ga saqlash
  useEffect(() => {
    if (readOnly || messages.length === 0) return;
    const summary: SessionSummary = {
      id: localId,
      examinerId: sessionExaminer,
      createdAt: messages[0]?.createdAt ?? Date.now(),
      overall: report?.overall ?? null,
      title: cueCard?.topic.replace(/^Describe /, "") ?? "IELTS Speaking imtihoni",
      messages,
      report,
    };
    setSessions((prev) => {
      const next = [summary, ...prev.filter((s) => s.id !== localId)].slice(0, 25);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* xotira to'la — e'tiborsiz */
      }
      return next;
    });
  }, [messages, report, cueCard, localId, sessionExaminer, readOnly]);

  const pushMessage = useCallback((m: Omit<ChatMessage, "id" | "createdAt">) => {
    const msg: ChatMessage = { ...m, id: uid(), createdAt: Date.now() };
    setMessages((prev) => [...prev, msg]);
    return msg;
  }, []);

  const callTurn = useCallback(
    async (args: { stage: Stage; asked: number; history: ChatMessage[]; answer: string | null; meta?: SttMeta & { englishRatio?: number; pronunciationBand?: number }; candidateId?: string; examiner: string; sid: string | null; card: CueCard | null }) => {
      const started = performance.now();
      const res = await postJson<TurnResponse>("/api/exam/turn", {
        sessionId: args.sid,
        examinerId: args.examiner,
        stage: args.stage,
        askedInStage: args.asked,
        history: args.history
          .filter((m) => m.role !== "system")
          .map((m) => ({ role: m.role as "examiner" | "candidate", text: m.text })),
        answer: args.answer,
        cueCard: args.card,
        plan: planRef.current,
        avoidCardIds: planRef.current ? undefined : recentCards(),
        stt: args.meta
          ? {
              languageDetected: args.meta.languageDetected,
              uzbekFragments: args.meta.uzbekFragments,
              englishRatio: args.meta.englishRatio,
              pronunciationBand: args.meta.pronunciationBand,
            }
          : null,
      });
      setMetrics((m) => ({
        ...m,
        turnLatencyMs: Math.round(performance.now() - started),
        uzbekFragments: res.uzbekFragments.length ? res.uzbekFragments : m.uzbekFragments,
        uzbekWarnings: m.uzbekWarnings + (res.uzbekFragments.length > 0 ? 1 : 0),
      }));
      setOffline(res.offline);
      if (res.sessionId) setSessionId(res.sessionId);
      if (res.plan && !planRef.current) {
        planRef.current = res.plan;
        rememberCard(res.plan.cardId);
      }
      if (res.cueCard) setCueCard(res.cueCard);
      if (res.feedback && args.candidateId) {
        const fb = res.feedback;
        setMessages((prev) => prev.map((m) => (m.id === args.candidateId ? { ...m, feedback: fb } : m)));
      }
      pushMessage({ role: "examiner", text: res.reply, stage: res.nextStage });
      setStage(res.nextStage);
      setAskedInStage(res.askedInStage);
      return res;
    },
    [pushMessage],
  );

  /** Yangi imtihonni boshlash */
  const start = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLocalId(uid());
    planRef.current = null;
    setSessionId(null);
    setMessages([]);
    setCueCard(null);
    setReport(null);
    setError(null);
    setReadOnly(false);
    setMetrics(emptyMetrics);
    setSessionExaminer(examinerId);
    setLoading(true);
    try {
      await callTurn({ stage: "IDLE", asked: 0, history: [], answer: null, examiner: examinerId, sid: null, card: null });
    } catch (e) {
      setError((e as Error).message);
      setStage("IDLE");
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }, [callTurn, examinerId]);

  /** Ovozni matnga o'girish (/api/stt) */
  const transcribe = useCallback(async (blob: Blob): Promise<SttResult> => {
    const form = new FormData();
    const ext = blob.type.includes("ogg") ? "ogg" : blob.type.includes("mp4") ? "m4a" : "webm";
    form.append("audio", blob, `answer.${ext}`);
    const res = await authFetch("/api/stt", { method: "POST", body: form });
    const data = (await res.json().catch(() => ({}))) as SttResult & { error?: string };
    if (!res.ok) throw new Error(currentT ? apiErrorMessage(data as never, currentT, res.status) : (data.error ?? "STT"));
    setMetrics((m) => ({
      ...m,
      sttLatencyMs: data.latencyMs,
      languageDetected: data.languageDetected,
      pronunciationNotes: data.pronunciationNotes,
    }));
    return data;
  }, []);

  /** Nomzod javobini yuborish */
  const submitAnswer = useCallback(
    async (text: string, meta: SttMeta & { englishRatio?: number; pronunciationBand?: number } = { source: "text" }) => {
      const answer = text.trim();
      if (!answer || busy.current || readOnly || !acceptsAnswers(stage)) return;
      busy.current = true;
      setError(null);
      const candidate = pushMessage({ role: "candidate", text: answer, stage, meta });
      if (meta.source === "text") setMetrics((m) => ({ ...m, languageDetected: meta.languageDetected ?? "text" }));
      setLoading(true);
      try {
        await callTurn({
          stage,
          asked: askedInStage,
          history: [...messages, candidate],
          answer,
          meta,
          candidateId: candidate.id,
          examiner: sessionExaminer,
          sid: sessionId,
          card: cueCard,
        });
      } catch (e) {
        setError((e as Error).message);
        // Xatoda javobni olib tashlamaymiz — foydalanuvchi qayta yuborishi mumkin
        setMessages((prev) => prev.filter((m) => m.id !== candidate.id));
        throw e;
      } finally {
        setLoading(false);
        busy.current = false;
      }
    },
    [askedInStage, callTurn, cueCard, messages, pushMessage, readOnly, sessionExaminer, sessionId, stage],
  );

  /** 2-qism tayyorlanish vaqti tugadi → gapirish */
  const finishPrep = useCallback(() => {
    if (stage !== "PART_2_PREP") return;
    pushMessage({
      role: "examiner",
      text: "Alright. Your preparation time is over. Please start speaking now, and I'll stop you after two minutes.",
      stage: "PART_2_SPEAK",
    });
    setStage("PART_2_SPEAK");
    setAskedInStage(1);
  }, [pushMessage, stage]);

  /** Yakuniy hisobot */
  const generateReport = useCallback(async () => {
    if (reportLoading) return;
    const turns: { stage: Stage; question: string; answer: string; languageDetected?: string; uzbekFragments?: string[]; scores?: TurnFeedback["scores"] }[] = [];
    let lastQuestion = "";
    for (const m of messages) {
      if (m.role === "examiner") lastQuestion = m.text;
      if (m.role === "candidate" && m.stage !== "IDLE") {
        turns.push({
          stage: m.stage,
          question: lastQuestion,
          answer: m.text,
          languageDetected: m.meta?.languageDetected,
          uzbekFragments: m.meta?.uzbekFragments,
          scores: m.feedback?.scores,
        });
      }
    }
    // Salomlashuvdagi ism-familiya javobi baholanmaydi
    const scored = turns.slice(1);
    if (scored.length === 0) {
      setError(t("sp.err.needAnswer"));
      return;
    }
    setReportLoading(true);
    setError(null);
    try {
      const r = await postJson<FinalReport>("/api/exam/report", {
        sessionId,
        examinerId: sessionExaminer,
        turns: scored.slice(-40),
      });
      setReport(r);
      setStage("EVALUATION");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReportLoading(false);
    }
  }, [messages, reportLoading, sessionExaminer, sessionId]);

  // EVALUATION bosqichiga yetganda hisobotni avtomatik yaratish
  const autoReported = useRef<string | null>(null);
  useEffect(() => {
    if (stage === "EVALUATION" && !report && !readOnly && autoReported.current !== localId) {
      autoReported.current = localId;
      void generateReport();
    }
  }, [stage, report, readOnly, localId, generateReport]);

  /** Tarixdan sessiyani ko'rish */
  const openSession = useCallback((s: SessionSummary) => {
    setLocalId(s.id);
    setMessages(s.messages);
    setReport(s.report);
    setSessionExaminer(s.examinerId);
    setStage(s.report ? "EVALUATION" : (s.messages.at(-1)?.stage ?? "IDLE"));
    setReadOnly(true);
    setCueCard(null);
    setError(null);
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setLocalId(uid());
    planRef.current = null;
    setSessionId(null);
    setMessages([]);
    setStage("IDLE");
    setAskedInStage(0);
    setCueCard(null);
    setReport(null);
    setError(null);
    setReadOnly(false);
    setMetrics(emptyMetrics);
  }, []);

  return {
    sessionId,
    stage,
    askedInStage,
    messages,
    cueCard,
    loading,
    error,
    setError,
    offline,
    report,
    reportLoading,
    metrics,
    sessions,
    readOnly,
    sessionExaminer,
    start,
    transcribe,
    submitAnswer,
    finishPrep,
    generateReport,
    openSession,
    deleteSession,
    reset,
  };
}
