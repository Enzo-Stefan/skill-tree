import { useCallback, useEffect, useRef, useState } from "react";
import { CELEBRATION_MS, type Celebration } from "../lib/celebration";

export type ActiveCelebration = Celebration & { n: number };

/** The celebration on screen, if any. It dismisses itself, and goes at once if its skill stops being passed. */
export function useCelebration(done: Set<string>) {
  const [current, setCurrent] = useState<ActiveCelebration | null>(null);
  const count = useRef(0);

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => setCurrent(null), CELEBRATION_MS);
    return () => window.clearTimeout(timer);
  }, [current]);

  // Cleared, not only hidden: a sync that removes and restores the skill must not bring it back.
  useEffect(() => {
    if (current && !done.has(current.skillId)) setCurrent(null);
  }, [current, done]);

  const celebrate = useCallback((next: Celebration | null) => {
    if (next) setCurrent({ ...next, n: ++count.current });
  }, []);
  const dismiss = useCallback(() => setCurrent(null), []);

  return { celebration: current && done.has(current.skillId) ? current : null, celebrate, dismiss };
}
