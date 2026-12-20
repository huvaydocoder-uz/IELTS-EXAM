"use client";

import { authFetch } from "@/lib/auth/client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Examiner } from "@/lib/types";

// Matnni ovozga o'girish: avval /api/tts (Gemini), bo'lmasa brauzer speechSynthesis.
// charIndex — taglavha (subtitr) sinxronizatsiyasi uchun hozir aytilayotgan belgi.

export type TtsEngine = "gemini" | "browser" | null;

function pickBrowserVoice(examiner: Examiner): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const { lang, preferredVoiceNames } = examiner.voiceConfig;
  for (const name of preferredVoiceNames) {
    const v = voices.find((x) => x.name.includes(name) && x.lang.startsWith(lang.slice(0, 2)));
    if (v) return v;
  }
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith("en"));
}

export function useTTS() {
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [charIndex, setCharIndex] = useState(0);
  const [engine, setEngine] = useState<TtsEngine>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const serverDisabled = useRef(false); // 501 kelgach serverga qayta murojaat qilmaymiz
  const cache = useRef(new Map<string, string>());
  const token = useRef(0);

  const stop = useCallback(() => {
    token.current++;
    audioRef.current?.pause();
    audioRef.current = null;
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeaking(false);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Ovozlar ro'yxati asinxron yuklanadi
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
    const urls = cache.current;
    return () => {
      stop();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [stop]);

  const speakBrowser = useCallback((value: string, examiner: Examiner, my: number) => {
    return new Promise<void>((resolve) => {
      if (!window.speechSynthesis) return resolve();
      const u = new SpeechSynthesisUtterance(value);
      const voice = pickBrowserVoice(examiner);
      if (voice) u.voice = voice;
      u.lang = examiner.voiceConfig.lang;
      u.rate = examiner.voiceConfig.rate;
      u.pitch = examiner.voiceConfig.pitch;
      u.onboundary = (e) => my === token.current && setCharIndex(e.charIndex + (e.charLength ?? 0));
      u.onend = u.onerror = () => {
        if (my === token.current) {
          setCharIndex(value.length);
          setSpeaking(false);
        }
        resolve();
      };
      setEngine("browser");
      setSpeaking(true);
      window.speechSynthesis.speak(u);
    });
  }, []);

  const speak = useCallback(
    async (value: string, examiner: Examiner): Promise<void> => {
      stop();
      const my = ++token.current;
      setText(value);
      setCharIndex(0);

      if (!serverDisabled.current) {
        try {
          setLoading(true);
          const key = `${examiner.id}::${value}`;
          let url = cache.current.get(key);
          if (!url) {
            const res = await authFetch("/api/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: value, examinerId: examiner.id }),
            });
            if (res.status === 501) serverDisabled.current = true;
            if (!res.ok || !res.headers.get("content-type")?.includes("audio")) throw new Error("fallback");
            url = URL.createObjectURL(await res.blob());
            cache.current.set(key, url);
          }
          if (my !== token.current) return;
          setLoading(false);
          const audio = new Audio(url);
          audio.playbackRate = Math.min(1.15, Math.max(0.85, examiner.voiceConfig.rate));
          audioRef.current = audio;
          setEngine("gemini");
          await new Promise<void>((resolve, reject) => {
            audio.ontimeupdate = () => {
              if (my !== token.current || !audio.duration) return;
              setCharIndex(Math.round((audio.currentTime / audio.duration) * value.length));
            };
            audio.onended = () => {
              if (my === token.current) {
                setCharIndex(value.length);
                setSpeaking(false);
              }
              resolve();
            };
            audio.onerror = () => reject(new Error("audio"));
            setSpeaking(true);
            audio.play().catch(reject);
          });
          return;
        } catch {
          if (my !== token.current) return;
          setLoading(false);
        }
      }
      setLoading(false);
      await speakBrowser(value, examiner, my);
    },
    [speakBrowser, stop],
  );

  return { speak, stop, speaking, loading, text, charIndex, engine };
}
