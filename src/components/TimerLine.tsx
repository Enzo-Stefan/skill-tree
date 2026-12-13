import { useMemo } from "react";
import type { LineState } from "./lineState";

interface Props extends Omit<LineState, "progress"> {
  progress?: number;
  startedAt: number | null;
}

export function TimerLine({ mode, phase, progress = 1, seconds, over, startedAt }: Props) {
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
