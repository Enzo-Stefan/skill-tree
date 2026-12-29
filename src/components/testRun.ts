import type { TestCheck } from "../types";


export type RunnableCheck = Exclude<TestCheck, { kind: "done" }>;

export type Phase = "ready" | "running" | "sideDone" | "passed" | "failed" | "finished";

interface Core {
  phase: Phase;
  side: number;
  hits: number;
  tries: number;
  count: number;
  startedAt: number | null;
  times: number[];
}

export interface RunState extends Core {
  check: RunnableCheck;
  limit: number | null;
  past: Core[];
}

export type RunAction =
  | { type: "start"; now: number }
  | { type: "hit"; now?: number }
  | { type: "miss"; now?: number }
  | { type: "add"; now?: number }
  | { type: "slip" }
  | { type: "stop"; now: number }
  | { type: "tick"; now: number }
  | { type: "nextSide" }
  | { type: "undo" }
  | { type: "restart" };

export function isRunnable(check: TestCheck | undefined): check is RunnableCheck {
  return check !== undefined && check.kind !== "done";
}

export function sideCount(check: RunnableCheck): number {
  return check.perSide ? 2 : 1;
}

export function runCount(check: RunnableCheck): number {
  if (check.kind !== "time") return 1;
  return check.tries ?? check.reps ?? 1;
}

export function needsStart(check: RunnableCheck): boolean {
  return check.kind === "time" || check.kind === "hold" || ((check.kind === "count" || check.kind === "hits") && check.seconds !== undefined);
}

export function timedTries(check: RunnableCheck): boolean {
  return check.kind === "hits" && check.seconds !== undefined;
}

function fresh(check: RunnableCheck, side: number): Core {
  return { phase: needsStart(check) ? "ready" : "running", side, hits: 0, tries: 0, count: 0, startedAt: null, times: [] };
}

export function startRun(check: RunnableCheck, limit: number | null): RunState {
  return { ...fresh(check, 0), check, limit, past: [] };
}

/** A run taken up again. A try whose clock was running is dropped, or the time away would count. */
export function resumeRun(left: RunState): RunState {
  if (left.startedAt === null) return left;
  return { ...left, phase: "ready", startedAt: null, count: 0, past: left.check.kind === "hits" ? left.past : [] };
}

export function elapsed(state: RunState, now: number): number {
  return state.startedAt === null ? 0 : Math.max(0, (now - state.startedAt) / 1000);
}

export function remaining(state: RunState, now: number): number | null {
  const total = countdownSeconds(state.check);
  if (total === null) return null;
  if (state.startedAt === null) return state.phase === "ready" ? total : 0;
  return Math.max(0, total - elapsed(state, now));
}

function countdownSeconds(check: RunnableCheck): number | null {
  if (check.kind === "hold") return check.seconds;
  if (check.kind === "count" || check.kind === "hits") return check.seconds ?? null;
  return null;
}

function countdownOver(state: RunState, now: number | undefined): boolean {
  if (now === undefined || state.phase !== "running" || state.startedAt === null) return false;
  return remaining(state, now) === 0;
}

function countdownEnded(state: RunState): RunState {
  const check = state.check;
  if (check.kind === "hold") return { ...state, ...sidePassed(state), past: [] };
  if (check.kind === "hits") {
    return withPast(state, afterHitOrMiss(state, { ...core(state), hits: state.hits + 1, tries: state.tries + 1 }));
  }
  return { ...state, phase: "failed", startedAt: null, past: [] };
}

function sidePassed(state: RunState): Core {
  const last = state.side + 1 >= sideCount(state.check);
  return { ...core(state), phase: last ? "passed" : "sideDone", startedAt: null };
}

function core(state: RunState): Core {
  const { phase, side, hits, tries, count, startedAt, times } = state;
  return { phase, side, hits, tries, count, startedAt, times };
}

function withPast(state: RunState, next: Core): RunState {
  const before = timedTries(state.check) ? { ...core(state), phase: "ready" as const, startedAt: null } : core(state);
  return { ...state, ...next, past: [...state.past, before] };
}

function afterHitOrMiss(state: RunState, next: Core): Core {
  const check = state.check;
  if (check.kind !== "hits") return next;
  if (next.hits >= check.needed) return sidePassed({ ...state, ...next });
  if (next.hits + (check.attempts - next.tries) < check.needed) return { ...next, phase: "failed", startedAt: null };
  return check.seconds !== undefined ? { ...next, phase: "ready", startedAt: null } : next;
}

function stopwatchStop(state: RunState, now: number): Core {
  const check = state.check;
  const time = Math.round(elapsed(state, now) * 100) / 100;
  const times = [...state.times, time];
  const next: Core = { ...core(state), startedAt: null, times };
  const runs = runCount(check);
  const lastRun = times.length >= runs;
  if (state.limit === null) return { ...next, phase: lastRun ? "finished" : "ready" };
  const under = time < state.limit;
  if (check.kind === "time" && check.reps !== undefined) {
    if (!under) return { ...next, phase: "failed" };
    return lastRun ? sidePassed({ ...state, ...next }) : { ...next, phase: "ready" };
  }
  if (under) return sidePassed({ ...state, ...next });
  return { ...next, phase: lastRun ? "failed" : "ready" };
}

export function runReducer(state: RunState, action: RunAction): RunState {
  const check = state.check;
  switch (action.type) {
    case "start":
      if (state.phase !== "ready") return state;
      return { ...state, phase: "running", startedAt: action.now };

    case "hit":
    case "miss": {
      if (check.kind !== "hits") return state;
      if (countdownOver(state, action.now)) return countdownEnded(state);
      if (state.phase !== "running") return state;
      const hit = action.type === "hit";
      if (hit && check.seconds !== undefined) return state;
      const next = { ...core(state), hits: state.hits + (hit ? 1 : 0), tries: state.tries + 1 };
      return withPast(state, afterHitOrMiss(state, next));
    }

    case "add": {
      if (check.kind !== "count") return state;
      if (countdownOver(state, action.now)) return countdownEnded(state);
      if (state.phase !== "running") return state;
      const next = { ...core(state), count: state.count + 1 };
      return withPast(state, next.count >= check.needed ? sidePassed({ ...state, ...next }) : next);
    }

    case "slip":
      if (check.kind !== "count" || !check.inARow || state.phase !== "running" || state.count === 0) return state;
      return withPast(state, { ...core(state), count: 0 });

    case "stop":
      if (countdownOver(state, action.now)) return countdownEnded(state);
      if (state.phase !== "running") return state;
      if (check.kind === "time") return { ...state, ...stopwatchStop(state, action.now), past: [] };
      if (check.kind === "hold" || (check.kind === "count" && check.seconds !== undefined)) {
        return { ...state, phase: "failed", startedAt: null, past: [] };
      }
      return state;

    case "tick": {
      if (state.phase !== "running") return state;
      return countdownOver(state, action.now) ? countdownEnded(state) : state;
    }

    case "nextSide":
      if (state.phase !== "sideDone") return state;
      return { ...state, ...fresh(check, state.side + 1), past: [] };

    case "undo": {
      if (!canUndo(state)) return state;
      const previous = state.past[state.past.length - 1];
      if (!previous) return state;
      return { ...state, ...previous, past: state.past.slice(0, -1) };
    }

    case "restart":
      return startRun(check, state.limit);
  }
}

export function canUndo(state: RunState): boolean {
  return state.past.length > 0 && !(timedTries(state.check) && state.startedAt !== null);
}

export function runResult(state: RunState): number | null {
  const check = state.check;
  if (check.kind !== "time" || check.perSide || state.times.length === 0) return null;
  if (state.phase !== "passed" && state.phase !== "failed" && state.phase !== "finished") return null;
  const value = check.reps !== undefined ? (state.times.length === check.reps ? Math.max(...state.times) : null) : Math.min(...state.times);
  return value !== null && value > 0 ? value : null;
}

export function formatClock(seconds: number, tenths = true, locale = "en"): string {
  const whole = tenths ? Math.floor(seconds) : Math.ceil(seconds);
  if (whole >= 60) return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  if (!tenths) return String(whole);
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.floor(seconds * 10) / 10);
}
