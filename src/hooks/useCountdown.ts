"use client";

import { useEffect, useRef, useState } from "react";

/** Teskari sanash taymeri. running=false bo'lsa to'xtaydi; key o'zgarsa qayta boshlanadi. */
export function useCountdown(seconds: number, running: boolean, onDone?: () => void, key?: string | number) {
  const [left, setLeft] = useState(seconds);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    setLeft(seconds);
  }, [seconds, key]);

  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now();
    const initial = left;
    const id = setInterval(() => {
      const next = initial - (Date.now() - startedAt) / 1000;
      if (next <= 0) {
        setLeft(0);
        clearInterval(id);
        doneRef.current?.();
      } else {
        setLeft(next);
      }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, key]);

  return left;
}
