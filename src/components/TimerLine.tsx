import { useMemo } from "react";
import type { LineState } from "./lineState";

interface Props extends LineState {
  startedAt: number | null;
}

// A thin decorative line under a clock. The digits carry the information, so it is hidden from screen readers.
// The running bar is one CSS animation over the whole duration, so it stays smooth between the clock's ticks.
export function TimerLine({ mode, phase, progress, seconds, over, startedAt }: Props) {
  // Read once per start: moving the delay on every render would make the bar jump.
  const delay = useMemo(() => (startedAt === null ? 0 : (startedAt - Date.now()) / 1000), [startedAt]);
  const animated = mode !== "slide" && phase === "running" && startedAt !== null;
  return (
    <span className="timer-line" aria-hidden="true" data-mode={mode} data-phase={phase} data-over={over || undefined}>
      <span
        key={animated ? startedAt : "still"}
        className="timer-line-bar"
        style={
          mode === "slide"
            ? undefined
            : animated
              ? ({ animationDuration: `${seconds}s`, animationDelay: `${delay}s`, "--timer-steps": Math.ceil(seconds) } as React.CSSProperties)
              : { transform: `scaleX(${progress})` }
        }
      />
    </span>
  );
}
