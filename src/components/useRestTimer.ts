import { useCallback, useEffect, useRef, useState } from "react";

export interface RestTimer {
  left: number | null;
  over: boolean;
  // For the progress line: the length of the running rest and when it began.
  total: number;
  startedAt: number | null;
  start: (seconds: number) => void;
  skip: () => void;
}

export function useRestTimer(): RestTimer {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const overTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const remaining = Math.ceil((endsAt - Date.now()) / 1000);
      if (remaining > 0) {
        setLeft(remaining);
        return;
      }
      setEndsAt(null);
      setLeft(null);
      setOver(true);
      window.clearTimeout(overTimer.current);
      overTimer.current = window.setTimeout(() => setOver(false), 4000);
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  useEffect(() => () => window.clearTimeout(overTimer.current), []);

  const start = useCallback((seconds: number) => {
    setOver(false);
    setTotal(seconds);
    setEndsAt(Date.now() + seconds * 1000);
  }, []);
  const skip = useCallback(() => {
    setEndsAt(null);
    setLeft(null);
    setOver(false);
  }, []);

  const startedAt = endsAt === null ? null : endsAt - total * 1000;

  return { left, over, total, startedAt, start, skip };
}
