"use client";

import { useCallback, useRef, useState } from "react";

// Brauzerning Web Speech API (Chrome/Edge) orqali ovozni matnga o'girish.
// GEMINI_API_KEY bo'lmaganda (oflayn demo) yoki Gemini STT xato bersa zaxira sifatida ishlatiladi.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Recognition = any;

function getCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useBrowserSTT() {
  const rec = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const interimText = useRef("");
  const active = useRef(false);
  const [interim, setInterim] = useState("");
  const supported = getCtor() !== null;

  const create = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return null;
    const r: Recognition = new Ctor();
    r.lang = "en-US";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e: any) => {
      let interimPart = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText.current += t.trim() + " ";
        else interimPart += t;
      }
      interimText.current = interimPart;
      setInterim((finalText.current + interimPart).trim());
    };
    r.onerror = () => undefined;
    // Chrome uzoq jimlikdan keyin to'xtatib qo'yadi — yozuv davom etsa qayta ishga tushiramiz
    r.onend = () => {
      if (active.current) {
        try {
          r.start();
        } catch {
          /* allaqachon ishlayapti */
        }
      }
    };
    return r;
  }, []);

  const start = useCallback(() => {
    finalText.current = "";
    interimText.current = "";
    setInterim("");
    const r = create();
    if (!r) return;
    rec.current = r;
    active.current = true;
    try {
      r.start();
    } catch {
      /* e'tiborsiz */
    }
  }, [create]);

  const pause = useCallback(() => {
    active.current = false;
    try {
      rec.current?.stop();
    } catch {
      /* e'tiborsiz */
    }
  }, []);

  const resume = useCallback(() => {
    if (!rec.current) return;
    active.current = true;
    try {
      rec.current.start();
    } catch {
      /* e'tiborsiz */
    }
  }, []);

  /** To'xtatib, yig'ilgan matnni qaytaradi (oxirgi natijalarni kutib) */
  const stop = useCallback(async (): Promise<string> => {
    const r = rec.current;
    active.current = false;
    if (r) {
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        r.onend = done;
        setTimeout(done, 1200);
        try {
          r.stop();
        } catch {
          resolve();
        }
      });
    }
    rec.current = null;
    const text = (finalText.current + " " + interimText.current).replace(/\s+/g, " ").trim();
    setInterim("");
    return text;
  }, []);

  const cancel = useCallback(() => {
    active.current = false;
    try {
      rec.current?.abort();
    } catch {
      /* e'tiborsiz */
    }
    rec.current = null;
    finalText.current = "";
    interimText.current = "";
    setInterim("");
  }, []);

  return { supported, interim, start, pause, resume, stop, cancel };
}
