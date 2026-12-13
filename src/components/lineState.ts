import type { RunState } from "./testRun";

export interface LineState {
  // drain: a countdown emptying. fill: a stopwatch heading for its limit. slide: a stopwatch with no limit.
  mode: "drain" | "fill" | "slide";
  phase: "idle" | "running" | "frozen";
  progress: number;
  seconds: number;
  over: boolean;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// stoppedAfter is how many seconds the last clock had run when it stopped. The run state drops the start
// time on stop, so a countdown cut short (give up, early pass) cannot be worked out from it.
export function lineState(state: RunState, now: number, stoppedAfter: number): LineState | null {
  const check = state.check;
  const phase = state.startedAt !== null ? "running" : state.phase === "ready" || state.phase === "running" ? "idle" : "frozen";
  const ran = state.startedAt === null ? 0 : (now - state.startedAt) / 1000;

  if (check.kind !== "time") {
    const total = check.seconds;
    if (total === undefined) return null;
    const progress = phase === "idle" ? 1 : clamp(1 - (phase === "running" ? ran : stoppedAfter) / total);
    return { mode: "drain", phase, progress, seconds: total, over: false };
  }

  if (state.limit === null) return { mode: "slide", phase, progress: 0, seconds: 0, over: false };
  const time = phase === "idle" ? 0 : phase === "running" ? ran : (state.times[state.times.length - 1] ?? 0);
  return { mode: "fill", phase, progress: clamp(time / state.limit), seconds: state.limit, over: time >= state.limit };
}
