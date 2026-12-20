"use client";

import { LoaderCircle, PanelLeft, PanelRight, Subtitles, Timer } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBrowserSTT } from "@/hooks/useBrowserSTT";
import { useCountdown } from "@/hooks/useCountdown";
import { useExam } from "@/hooks/useExam";
import { useRecorder } from "@/hooks/useRecorder";
import { useTTS } from "@/hooks/useTTS";
import { authFetch } from "@/lib/auth/client";
import type { PublicUser } from "@/lib/auth/roles";
import { DEFAULT_EXAMINER_ID, getExaminer } from "@/lib/examiners";
import { EXAM_CONFIG, STAGE_LABELS, acceptsAnswers, examProgress, formatTime } from "@/lib/exam-machine";
import { detectUzbek } from "@/lib/offline";
import type { Examiner } from "@/lib/types";
import { ChatMessages } from "./ChatMessages";
import { Composer } from "./Composer";
import { CueCardView } from "./CueCardView";
import { ExaminerPicker } from "./ExaminerPicker";
import { InsightsPanel } from "./InsightsPanel";
import { ReportView } from "./ReportView";
import { Sidebar } from "./Sidebar";
import { Avatar, IconButton, cn } from "./ui";

type ServerStatus = { gemini: boolean; database: boolean; ttsModel: string | null };

// Asosiy ilova: chap panel + markaziy suhbat + o'ng ko'rsatkichlar paneli
export type Quota = { limit: number | null; used: number; left: number | null };

export function ExamApp({ user }: { user: PublicUser }) {
  const [quota, setQuota] = useState<Quota | null>(null);
  const refreshQuota = useCallback(() => {
    authFetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { quota?: Quota } | null) => d?.quota && setQuota(d.quota))
      .catch(() => undefined);
  }, []);
  const [examinerId, setExaminerId] = useState(DEFAULT_EXAMINER_ID);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [showLive, setShowLive] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<ServerStatus | null>(null);

  const exam = useExam(examinerId, user.id);
  const tts = useTTS();
  const examiner = getExaminer(exam.sessionExaminer || examinerId);
  const maxSeconds = exam.stage === "PART_2_SPEAK" ? EXAM_CONFIG.part2SpeakSeconds : 180;
  const rawRecorder = useRecorder({ maxSeconds });
  const browserStt = useBrowserSTT();
  // Yozuv bilan parallel ravishda brauzer nutq aniqlagichini boshqaramiz
  const recorder = useMemo(
    () => ({
      ...rawRecorder,
      start: async () => {
        await rawRecorder.start();
        browserStt.start();
      },
      pause: () => {
        rawRecorder.pause();
        browserStt.pause();
      },
      resume: () => {
        rawRecorder.resume();
        browserStt.resume();
      },
      cancel: () => {
        rawRecorder.cancel();
        browserStt.cancel();
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rawRecorder.status, rawRecorder.levels, rawRecorder.elapsed, rawRecorder.error, rawRecorder.overLimit],
  );

  // Sozlamalarni tiklash va ekran o'lchamiga moslash
  useEffect(() => {
    const saved = localStorage.getItem("examinerId");
    if (saved) setExaminerId(getExaminer(saved).id);
    if (localStorage.getItem("autoPlay") === "0") setAutoPlay(false);
    if (window.innerWidth < 768) setLeftOpen(false);
    if (window.innerWidth >= 1280) setRightOpen(true);
    refreshQuota();
    authFetch("/api/sessions")
      .then((r) => r.json())
      .then((d: { status?: ServerStatus }) => d.status && setStatus(d.status))
      .catch(() => undefined);
  }, []);

  const selectExaminer = (id: string) => {
    setExaminerId(id);
    localStorage.setItem("examinerId", id);
  };

  // Yangi imtihon oluvchi xabari kelganda avtomatik eshittirish
  const lastSpokenId = useRef<string | null>(null);
  useEffect(() => {
    const last = exam.messages.at(-1);
    if (!last || last.role !== "examiner" || exam.readOnly) return;
    if (lastSpokenId.current === last.id) return;
    lastSpokenId.current = last.id;
    if (autoPlay) void tts.speak(last.text, examiner);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.messages, autoPlay, exam.readOnly]);

  // 2-qism: tayyorlanish taymeri (60 s) → avtomatik gapirishga o'tish
  const prepLeft = useCountdown(
    EXAM_CONFIG.part2PrepSeconds,
    exam.stage === "PART_2_PREP" && !tts.speaking && !tts.loading,
    exam.finishPrep,
    exam.stage === "PART_2_PREP" ? "prep" : "x",
  );

  const stopAndSend = useCallback(async () => {
    const [blob, browserText] = await Promise.all([rawRecorder.stop(), browserStt.stop()]);
    if (!blob) return;
    if (blob.size < 1500) {
      exam.setError("Yozuv juda qisqa. Qaytadan gapirib ko'ring.");
      return;
    }
    setBusy("Ovoz matnga o'girilmoqda…");
    try {
      // Gemini kaliti bo'lmasa yoki Gemini STT xato bersa — brauzer transkripsiyasiga o'tamiz
      const useGemini = status?.gemini !== false;
      let stt: Awaited<ReturnType<typeof exam.transcribe>> | null = null;
      if (useGemini) {
        try {
          stt = await exam.transcribe(blob);
        } catch (e) {
          if (!browserText) throw e;
        }
      }
      if (!stt) {
        if (!browserText) {
          exam.setError(
            browserStt.supported
              ? "Nutq aniqlanmadi. Inglizcha aniqroq gapirib ko'ring yoki javobni yozib yuboring."
              : "Bu brauzer ovozni matnga o'gira olmaydi (Chrome yoki Edge'dan foydalaning) — javobni yozib yuboring.",
          );
          return;
        }
        const uz = detectUzbek(browserText);
        stt = {
          rawTranscript: browserText,
          languageDetected: uz.language,
          uzbekMixing: uz.fragments.length > 0,
          uzbekFragments: uz.fragments,
          englishRatio: 1 - uz.ratio,
          latencyMs: 0,
        } as unknown as Awaited<ReturnType<typeof exam.transcribe>>;
      }
      if (!stt.rawTranscript.trim() || stt.languageDetected === "silence") {
        exam.setError("Nutq aniqlanmadi. Mikrofonni tekshirib, qayta urinib ko'ring.");
        return;
      }
      setBusy("Imtihon oluvchi o'ylayapti…");
      await exam.submitAnswer(stt.rawTranscript, {
        source: "voice",
        languageDetected: stt.languageDetected,
        uzbekMixing: stt.uzbekMixing,
        uzbekFragments: stt.uzbekFragments,
        sttLatencyMs: stt.latencyMs,
        englishRatio: stt.englishRatio,
        pronunciationBand: stt.pronunciationBand,
      });
    } catch (e) {
      exam.setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }, [exam, rawRecorder, browserStt, status]);

  // 2-qism: gapirish taymeri (2 daqiqa) → vaqt tugasa avtomatik yuborish
  const speakRunning = exam.stage === "PART_2_SPEAK" && !tts.speaking && !tts.loading && !busy && !exam.loading;
  const speakLeft = useCountdown(
    EXAM_CONFIG.part2SpeakSeconds,
    speakRunning,
    () => {
      if (recorder.status === "recording" || recorder.status === "paused") void stopAndSend();
    },
    exam.stage === "PART_2_SPEAK" ? "speak" : "x",
  );

  // Maksimal yozish vaqtidan oshsa avtomatik yuborish
  useEffect(() => {
    if (recorder.overLimit && recorder.status === "recording") void stopAndSend();
  }, [recorder.overLimit, recorder.status, stopAndSend]);

  // Gapira boshlaganda imtihon oluvchi ovozini to'xtatish
  useEffect(() => {
    if (recorder.status === "recording") tts.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.status]);

  const sendText = async (text: string) => {
    const uz = detectUzbek(text);
    setBusy("Imtihon oluvchi o'ylayapti…");
    try {
      await exam.submitAnswer(text, {
        source: "text",
        languageDetected: uz.language,
        uzbekMixing: uz.fragments.length > 0,
        uzbekFragments: uz.fragments,
        englishRatio: 1 - uz.ratio,
      });
    } finally {
      setBusy(null);
    }
  };

  const startExam = async () => {
    setPickerOpen(false);
    recorder.cancel();
    tts.stop();
    lastSpokenId.current = null;
    await exam.start();
    refreshQuota();
  };

  const newExam = () => {
    tts.stop();
    recorder.cancel();
    exam.reset();
    setPickerOpen(true);
  };

  const previewVoice = (ex: Examiner) =>
    void tts.speak(`Hello, my name is ${ex.name}. I will be your examiner today.`, ex);

  const progress = examProgress(exam.stage, exam.askedInStage);
  const canAnswer = acceptsAnswers(exam.stage) && !exam.readOnly;
  const composerDisabled = !canAnswer || exam.loading || Boolean(busy);
  const started = exam.messages.length > 0;
  const placeholder =
    exam.stage === "PART_2_PREP"
      ? "Tayyorlanish vaqti… eslatmalarni kartochkaga yozing"
      : exam.readOnly
        ? "Bu saqlangan sessiya (faqat ko'rish)"
        : exam.stage === "EVALUATION"
          ? "Imtihon yakunlandi"
          : "Inglizcha javob yozing yoki mikrofonni bosing…";

  const caption = useMemo(() => {
    if (!tts.speaking || !tts.text) return null;
    // Hozir aytilayotgan gapni ajratib olish (subtitr)
    const sentences = tts.text.match(/[^.!?]+[.!?]*\s*/g) ?? [tts.text];
    let acc = 0;
    for (const s of sentences) {
      if (tts.charIndex <= acc + s.length) return s.trim();
      acc += s.length;
    }
    return sentences.at(-1)?.trim() ?? null;
  }, [tts.speaking, tts.text, tts.charIndex]);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        open={leftOpen}
        onClose={() => setLeftOpen(false)}
        examinerId={examinerId}
        sessions={exam.sessions}
        activeId={started ? (exam.sessions.find((s) => s.messages === exam.messages)?.id ?? null) : null}
        onNew={newExam}
        onPickExaminer={() => setPickerOpen(true)}
        onOpenSession={(s) => {
          tts.stop();
          recorder.cancel();
          exam.openSession(s);
          if (window.innerWidth < 768) setLeftOpen(false);
        }}
        onDeleteSession={exam.deleteSession}
        user={user}
        quota={quota}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Yuqori panel: joriy qism, taymer, progress */}
        <header className="flex items-center gap-2 border-b border-line px-3 py-2">
          {!leftOpen && (
            <IconButton onClick={() => setLeftOpen(true)} aria-label="Chap panel">
              <PanelLeft size={18} />
            </IconButton>
          )}
          <button
            onClick={() => setPickerOpen(true)}
            className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-surface-2"
            title="Imtihon oluvchini almashtirish"
          >
            <Avatar examiner={examiner} size={26} />
            <span className="hidden text-sm font-medium sm:inline">{examiner.name}</span>
          </button>
          <div className="mx-2 flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="truncate font-medium">{STAGE_LABELS[exam.stage]}</span>
              {exam.offline && <span className="rounded bg-warn/15 px-1.5 py-0.5 text-warn">oflayn demo</span>}
              {exam.readOnly && <span className="rounded bg-surface-2 px-1.5 py-0.5 text-muted">arxiv</span>}
            </div>
            <div className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-surface-2">
              <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
          {(exam.stage === "PART_2_PREP" || exam.stage === "PART_2_SPEAK") && !exam.readOnly && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-lg bg-surface-2 px-2 py-1 text-sm tabular-nums",
                (exam.stage === "PART_2_PREP" ? prepLeft : speakLeft) < 15 && "text-danger",
              )}
            >
              <Timer size={14} />
              {formatTime(exam.stage === "PART_2_PREP" ? prepLeft : speakLeft)}
            </span>
          )}
          <IconButton onClick={() => setRightOpen((v) => !v)} aria-label="Ko'rsatkichlar paneli">
            <PanelRight size={18} />
          </IconButton>
        </header>

        <div className="flex-1 overflow-y-auto">
          {!started ? (
            <Welcome examiner={examiner} onStart={startExam} onPick={() => setPickerOpen(true)} loading={exam.loading} error={exam.error} />
          ) : (
            <>
              <ChatMessages
                messages={exam.messages}
                examiner={examiner}
                speakingText={tts.text}
                charIndex={tts.charIndex}
                speaking={tts.speaking}
                onReplay={(t) => void tts.speak(t, examiner)}
                showFeedback={showLive || Boolean(exam.report)}
                loading={exam.loading}
              />
              {exam.cueCard && (exam.stage === "PART_2_PREP" || exam.stage === "PART_2_SPEAK") && !exam.readOnly && (
                <CueCardView
                  card={exam.cueCard}
                  stage={exam.stage}
                  timeLeft={exam.stage === "PART_2_PREP" ? prepLeft : speakLeft}
                  total={exam.stage === "PART_2_PREP" ? EXAM_CONFIG.part2PrepSeconds : EXAM_CONFIG.part2SpeakSeconds}
                  onSkipPrep={exam.finishPrep}
                />
              )}
              {exam.reportLoading && (
                <div className="mx-auto my-6 flex max-w-3xl items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-4 text-sm">
                  <LoaderCircle className="animate-spin text-accent" size={18} />
                  Yakuniy hisobot va Band 8+ namunaviy javoblar tayyorlanmoqda…
                </div>
              )}
              {exam.report && <ReportView report={exam.report} onNew={newExam} />}
              {exam.stage === "EVALUATION" && !exam.report && !exam.reportLoading && !exam.readOnly && (
                <div className="mx-auto my-4 max-w-3xl px-4">
                  <button onClick={() => void exam.generateReport()} className="rounded-lg bg-accent px-4 py-2 text-sm text-white">
                    Hisobotni qayta yaratish
                  </button>
                </div>
              )}
              {!exam.report && !exam.readOnly && exam.stage !== "EVALUATION" && exam.messages.some((m) => m.feedback) && (
                <div className="mx-auto max-w-3xl px-4 pb-2 text-right">
                  <button onClick={() => void exam.generateReport()} className="text-xs text-muted underline hover:text-ink">
                    Imtihonni hozir yakunlab, baholash
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {exam.error && (
          <div className="mx-auto mb-2 flex w-full max-w-3xl items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            <span>{exam.error}</span>
            <button onClick={() => exam.setError(null)} className="text-xs underline">
              yopish
            </button>
          </div>
        )}

        {browserStt.interim && (recorder.status === "recording" || recorder.status === "paused") && (
          <div className="no-print mx-auto mb-2 max-w-3xl px-4 text-center text-sm italic text-muted" lang="en">
            {browserStt.interim}
          </div>
        )}

        {caption && (
          <div className="no-print mx-auto mb-2 flex max-w-3xl items-center gap-2 rounded-full bg-ink/85 px-4 py-1.5 text-sm text-bg" lang="en">
            <Subtitles size={14} className="shrink-0 opacity-70" />
            <span>{caption}</span>
            <span className="text-[10px] opacity-60">{tts.engine === "gemini" ? "Gemini TTS" : "brauzer"}</span>
          </div>
        )}

        {started && (
          <Composer
            recorder={recorder}
            disabled={composerDisabled}
            busyLabel={busy ?? (exam.loading ? "Imtihon oluvchi o'ylayapti…" : null)}
            placeholder={placeholder}
            onSendText={sendText}
            onStopAndSend={() => void stopAndSend()}
            autoPlay={autoPlay}
            onToggleAutoPlay={() => {
              const next = !autoPlay;
              setAutoPlay(next);
              localStorage.setItem("autoPlay", next ? "1" : "0");
              if (!next) tts.stop();
            }}
            limitSeconds={exam.stage === "PART_2_SPEAK" ? EXAM_CONFIG.part2SpeakSeconds : null}
          />
        )}
      </main>

      <InsightsPanel
        open={rightOpen}
        onClose={() => setRightOpen(false)}
        metrics={exam.metrics}
        messages={exam.messages}
        report={exam.report}
        status={status}
        showLive={showLive}
        onToggleLive={() => setShowLive((v) => !v)}
      />

      <ExaminerPicker
        open={pickerOpen}
        selectedId={examinerId}
        onSelect={selectExaminer}
        onClose={() => setPickerOpen(false)}
        onPreview={previewVoice}
        onStart={startExam}
      />
    </div>
  );
}

function Welcome({
  examiner,
  onStart,
  onPick,
  loading,
  error,
}: {
  examiner: Examiner;
  onStart: () => void;
  onPick: () => void;
  loading: boolean;
  error: string | null;
}) {
  const steps = [
    ["🎙️", "Ovoz", "Inglizcha (yoki aralash) gapirasiz"],
    ["📝", "Gemini STT", "Ovoz matnga o'giriladi, til aniqlanadi"],
    ["🧑‍🏫", "Imtihon oluvchi", "Faqat inglizcha savol beradi va baholaydi"],
    ["🔊", "TTS", "Javob ovozda eshittiriladi, subtitr bilan"],
  ];
  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-4 py-10 text-center">
      <span className="text-4xl text-accent">✺</span>
      <h1 className="mt-3 font-serif text-3xl sm:text-4xl">IELTS Speaking darajangizni tekshiring</h1>
      <p className="mt-3 text-muted">
        To&apos;liq 3 qismli sinov: tanishuv, Cue Card (1 daqiqa tayyorlanish + 2 daqiqa gapirish) va chuqur muhokama.
        Oxirida 4 mezon bo&apos;yicha Band balli va Band 8+ namunaviy javoblar.
      </p>

      <div className="mt-6 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map(([icon, title, desc], i) => (
          <div key={title} className="rounded-xl border border-line bg-surface p-3 text-left">
            <div className="text-xl">{icon}</div>
            <div className="mt-1 text-sm font-medium">
              {i + 1}. {title}
            </div>
            <div className="text-xs text-muted">{desc}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left">
        <Avatar examiner={examiner} size={44} />
        <div className="min-w-0 flex-1">
          <div className="font-medium">{examiner.name}</div>
          <div className="text-xs text-muted">
            {examiner.accent} · {examiner.description}
          </div>
        </div>
        <button onClick={onPick} className="rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface-2">
          Almashtirish
        </button>
      </div>

      <button
        onClick={onStart}
        disabled={loading}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-60"
      >
        {loading && <LoaderCircle size={18} className="animate-spin" />}
        Imtihonni boshlash
      </button>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <p className="mt-4 text-xs text-muted">Mikrofon ruxsati so&apos;raladi. Ruxsat bermasangiz, javoblarni yozma kiritishingiz mumkin.</p>
    </div>
  );
}
