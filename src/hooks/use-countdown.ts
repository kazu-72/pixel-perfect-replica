import { useCallback, useEffect, useRef, useState } from "react";

export type CountdownState = "idle" | "running" | "paused" | "done";

/** Timestamp-based countdown (accurate even if the tab throttles timers). */
export function useCountdown(totalSeconds: number, onDone?: () => void) {
  const [state, setState] = useState<CountdownState>("idle");
  const [remainingMs, setRemainingMs] = useState(totalSeconds * 1000);
  const endAt = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (state === "idle") setRemainingMs(totalSeconds * 1000);
  }, [totalSeconds, state]);

  useEffect(() => {
    if (state !== "running") return;
    const id = setInterval(() => {
      const left = endAt.current - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        setState("done");
        doneRef.current?.();
      } else setRemainingMs(left);
    }, 100);
    return () => clearInterval(id);
  }, [state]);

  const start = useCallback(() => {
    endAt.current = Date.now() + totalSeconds * 1000;
    setRemainingMs(totalSeconds * 1000);
    setState("running");
  }, [totalSeconds]);
  const pause = useCallback(() => setState((s) => (s === "running" ? "paused" : s)), []);
  const resume = useCallback(() => {
    endAt.current = Date.now() + remainingMs;
    setState("running");
  }, [remainingMs]);
  const reset = useCallback(() => {
    setState("idle");
    setRemainingMs(totalSeconds * 1000);
  }, [totalSeconds]);

  return { state, remainingMs, elapsedMs: totalSeconds * 1000 - remainingMs, start, pause, resume, reset };
}
