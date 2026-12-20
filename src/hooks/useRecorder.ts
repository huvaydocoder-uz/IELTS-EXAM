"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Mikrofon orqali ovoz yozish: to'lqin indikatori, pauza/davom, qayta yozish.

export type RecorderStatus =
  | "idle"
  | "requesting"
  | "recording"
  | "paused"
  | "denied"
  | "unsupported";

const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];
const BARS = 32;

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
}

export function useRecorder({ maxSeconds = 180 }: { maxSeconds?: number } = {}) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopResolver = useRef<((b: Blob | null) => void) | null>(null);
  const statusRef = useRef<RecorderStatus>("idle");
  statusRef.current = status;

  useEffect(() => {
    if (typeof window !== "undefined" && (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")) {
      setStatus("unsupported");
    }
  }, []);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    rafRef.current = null;
    tickRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = null;
    setLevels(Array(BARS).fill(0));
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    if (statusRef.current === "recording") return;
    setError(null);
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      // To'lqin indikatori uchun analizator
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        analyser.getByteFrequencyData(data);
        const step = Math.max(1, Math.floor(data.length / BARS));
        const next = Array.from({ length: BARS }, (_, i) => (data[i * step] ?? 0) / 255);
        setLevels(statusRef.current === "paused" ? next.map(() => 0.03) : next);
        rafRef.current = requestAnimationFrame(draw);
      };
      draw();

      const mimeType = pickMime();
      const rec = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 64000 } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = () => {
        const blob = chunksRef.current.length
          ? new Blob(chunksRef.current, { type: rec.mimeType || mimeType || "audio/webm" })
          : null;
        cleanup();
        stopResolver.current?.(blob);
        stopResolver.current = null;
      };
      rec.start(250);
      recRef.current = rec;
      setElapsed(0);
      tickRef.current = setInterval(() => {
        if (statusRef.current === "recording") setElapsed((s) => s + 0.25);
      }, 250);
      setStatus("recording");
    } catch (err) {
      cleanup();
      const name = (err as DOMException)?.name;
      if (name === "NotAllowedError" || name === "SecurityError") {
        setStatus("denied");
        setError("Mikrofonga ruxsat berilmadi. Matnli rejimdan foydalanishingiz mumkin.");
      } else {
        setStatus("idle");
        setError("Mikrofon topilmadi yoki band. Matnli rejimdan foydalaning.");
      }
    }
  }, [cleanup]);

  const pause = useCallback(() => {
    if (recRef.current?.state === "recording") {
      recRef.current.pause();
      setStatus("paused");
    }
  }, []);

  const resume = useCallback(() => {
    if (recRef.current?.state === "paused") {
      recRef.current.resume();
      setStatus("recording");
    }
  }, []);

  /** Yozishni tugatib, audio Blob qaytaradi */
  const stop = useCallback((): Promise<Blob | null> => {
    const rec = recRef.current;
    if (!rec || rec.state === "inactive") return Promise.resolve(null);
    return new Promise((resolve) => {
      stopResolver.current = resolve;
      rec.stop();
      recRef.current = null;
      setStatus("idle");
    });
  }, []);

  /** Yozuvni bekor qilish (qayta yozish uchun) */
  const cancel = useCallback(() => {
    const rec = recRef.current;
    stopResolver.current = null;
    if (rec && rec.state !== "inactive") {
      rec.onstop = () => cleanup();
      rec.stop();
    }
    recRef.current = null;
    chunksRef.current = [];
    setElapsed(0);
    setStatus((s) => (s === "denied" || s === "unsupported" ? s : "idle"));
  }, [cleanup]);

  // Maksimal davomiylikdan oshsa avtomatik to'xtatish signali
  const overLimit = elapsed >= maxSeconds;

  return { status, levels, elapsed, error, overLimit, start, pause, resume, stop, cancel };
}
