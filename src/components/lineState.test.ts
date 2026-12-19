import { describe, expect, it } from "vitest";
import { lineState } from "./lineState";
import { runReducer, startRun, type RunAction, type RunnableCheck, type RunState } from "./testRun";

const T0 = 1_000_000;

function run(check: RunnableCheck, limit: number | null, ...actions: RunAction[]): RunState {
  return actions.reduce(runReducer, startRun(check, limit));
}
const start: RunAction = { type: "start", now: T0 };
const hold: RunnableCheck = { kind: "hold", seconds: 20 };

describe("countdown line", () => {
  it("is full before the start and drains with real time", () => {
    expect(lineState(run(hold, null), T0, 0)).toMatchObject({ mode: "drain", phase: "idle", progress: 1 });
    expect(lineState(run(hold, null, start), T0 + 5_000, 0)).toMatchObject({ phase: "running", progress: 0.75, seconds: 20 });
  });

  it("freezes where it was stopped, and empty when it ran out", () => {
    const gaveUp = run(hold, null, start, { type: "stop", now: T0 + 5_000 });
    expect(lineState(gaveUp, T0 + 9_000, 5)).toMatchObject({ phase: "frozen", progress: 0.75 });
    const done = run(hold, null, start, { type: "tick", now: T0 + 20_050 });
    expect(lineState(done, T0 + 30_000, 20.05)).toMatchObject({ phase: "frozen", progress: 0 });
  });

  it("is full again for the second side", () => {
    const next = run({ kind: "hold", seconds: 20, perSide: true }, null, start, { type: "tick", now: T0 + 21_000 }, { type: "nextSide" });
    expect(lineState(next, T0 + 25_000, 21)).toMatchObject({ phase: "idle", progress: 1 });
  });

  it("covers timed counts and timed hits, and is absent without a clock", () => {
    expect(lineState(run({ kind: "count", needed: 40, seconds: 60 }, null, start), T0 + 30_000, 0)).toMatchObject({ mode: "drain", progress: 0.5 });
    expect(lineState(run({ kind: "hits", needed: 4, attempts: 5, seconds: 10 }, null), T0, 0)).toMatchObject({ mode: "drain", phase: "idle" });
    expect(lineState(run({ kind: "count", needed: 10 }, null), T0, 0)).toBeNull();
    expect(lineState(run({ kind: "hits", needed: 8, attempts: 10 }, null), T0, 0)).toBeNull();
  });
});

describe("stopwatch line", () => {
  const timed: RunnableCheck = { kind: "time", under: 10 };

  it("fills toward the limit, then stops at the recorded time", () => {
    expect(lineState(run(timed, 10), T0, 0)).toMatchObject({ mode: "fill", phase: "idle", progress: 0, over: false });
    expect(lineState(run(timed, 10, start), T0 + 4_000, 0)).toMatchObject({ phase: "running", progress: 0.4, over: false });
    const under = run(timed, 10, start, { type: "stop", now: T0 + 8_000 });
    expect(lineState(under, T0 + 60_000, 8)).toMatchObject({ phase: "frozen", progress: 0.8, over: false });
  });

  it("flags going over the limit and never passes full", () => {
    expect(lineState(run(timed, 10, start), T0 + 12_000, 0)).toMatchObject({ progress: 1, over: true });
    const slow = run(timed, 10, start, { type: "stop", now: T0 + 12_000 });
    expect(lineState(slow, T0 + 13_000, 12)).toMatchObject({ phase: "frozen", progress: 1, over: true });
  });

  it("slides when there is no limit", () => {
    const open: RunnableCheck = { kind: "time", tries: 3 };
    expect(lineState(run(open, null), T0, 0)).toMatchObject({ mode: "slide", phase: "idle" });
    expect(lineState(run(open, null, start), T0 + 1_000, 0)).toMatchObject({ mode: "slide", phase: "running" });
  });
});
