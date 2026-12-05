import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { weights } from "../data/weights";
import type { Tree } from "../types";
import {
  addResult,
  bestProgression,
  bestResult,
  cleanResults,
  isNewBestResult,
  loadResults,
  mergeResults,
  replayResults,
  removeResult,
  resultDirection,
  saveResults,
  type TestResult,
} from "./results";

const skill = (id: string) => football.skills.find((s) => s.id === id)!;
const sprint = (date: string, value: number): TestResult => ({ skillId: "ft2", date, value });

const withReps: Tree = {
  ...football,
  skills: football.skills.map((s) =>
    s.id === "bc1" ? { ...s, targets: { text: "{n} juggles.", values: { beginner: 20, intermediate: 40, advanced: 60, expert: 100 } } } : s,
  ),
};

describe("which way is better", () => {
  it("is lower for timed targets that drop each level", () => {
    expect(resultDirection(football, skill("ft2"))).toBe("lower");
    expect(resultDirection(football, skill("ft4"))).toBe("lower");
  });

  it("is higher for targets that rise each level", () => {
    expect(resultDirection(withReps, withReps.skills.find((s) => s.id === "bc1")!)).toBe("higher");
  });

  it("is unknown for skills without number targets, or trees without levels", () => {
    expect(resultDirection(football, skill("bc1"))).toBeNull();
    expect(resultDirection(weights, weights.skills[1])).toBeNull();
  });
});

describe("keeping results", () => {
  it("drops broken entries and skills that can't store results, keeping date order", () => {
    const raw = [
      sprint("2026-11-20", 5.7),
      { skillId: "bc1", date: "2026-11-19", value: 20 },
      { skillId: "gone", date: "2026-11-19", value: 5 },
      sprint("2026-02-31", 5.5),
      { skillId: "ft2", date: "2026-11-18", value: "fast" },
      sprint("2026-11-18", 5.9),
      null,
    ];
    expect(cleanResults(football, raw)).toEqual([sprint("2026-11-18", 5.9), sprint("2026-11-20", 5.7)]);
    expect(cleanResults(football, { not: "a list" })).toEqual([]);
  });

  it("adds in date order and removes only the last matching entry", () => {
    let log = addResult(football, [], sprint("2026-11-20", 5.7));
    log = addResult(football, log, sprint("2026-11-18", 5.9));
    log = addResult(football, log, sprint("2026-11-20", 5.7));
    expect(log).toEqual([sprint("2026-11-18", 5.9), sprint("2026-11-20", 5.7), sprint("2026-11-20", 5.7)]);
    expect(removeResult(log, sprint("2026-11-20", 5.7))).toEqual([sprint("2026-11-18", 5.9), sprint("2026-11-20", 5.7)]);
    expect(removeResult(log, sprint("2026-11-21", 5.7))).toBe(log);
  });

  it("saves and loads per tree, cleaning on the way in", () => {
    const store = new Map<string, string>();
    const real = globalThis.localStorage;
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as Storage;
    try {
      saveResults(football.id, [sprint("2026-11-20", 5.7), { skillId: "gone", date: "2026-11-20", value: 1 }]);
      expect(loadResults(football)).toEqual([sprint("2026-11-20", 5.7)]);
      store.set("skill-tree:football:results", "not json");
      expect(loadResults(football)).toEqual([]);
    } finally {
      globalThis.localStorage = real;
    }
  });
});

describe("bests", () => {
  const log = [sprint("2026-11-01", 6.1), sprint("2026-11-08", 5.9), sprint("2026-11-15", 6.0), sprint("2026-11-22", 5.9)];

  it("picks the fastest time, the earliest when matched later", () => {
    expect(bestResult(football, log, "ft2")).toEqual(sprint("2026-11-08", 5.9));
    expect(bestResult(football, log, "ft4")).toBeNull();
  });

  it("keeps the best time when a slower run is saved after it (what a challenge shares)", () => {
    const runs = [sprint("2026-11-08", 12.8), sprint("2026-11-09", 14.0)];
    expect(bestResult(football, runs, "ft2")?.value).toBe(12.8);
  });

  it("picks the highest count when higher is better", () => {
    const reps = [
      { skillId: "bc1", date: "2026-11-01", value: 18 },
      { skillId: "bc1", date: "2026-11-02", value: 25 },
    ];
    expect(bestResult(withReps, reps, "bc1")?.value).toBe(25);
  });

  it("lists each time the best got better", () => {
    expect(bestProgression(football, log, "ft2")).toEqual([sprint("2026-11-01", 6.1), sprint("2026-11-08", 5.9)]);
  });

  it("knows a new best", () => {
    expect(isNewBestResult(football, [], sprint("2026-11-29", 7))).toBe(true);
    expect(isNewBestResult(football, log, sprint("2026-11-29", 5.8))).toBe(true);
    expect(isNewBestResult(football, log, sprint("2026-11-29", 5.9))).toBe(false);
  });
});

describe("merging results (account sync)", () => {
  it("keeps results from both, and one copy of a result both already have", () => {
    const here = [sprint("2026-11-18", 6.0), sprint("2026-11-20", 5.7)];
    const account = [sprint("2026-11-18", 6.0), sprint("2026-11-19", 5.9)];
    expect(mergeResults(football, here, account)).toEqual([sprint("2026-11-18", 6.0), sprint("2026-11-19", 5.9), sprint("2026-11-20", 5.7)]);
  });

  it("replays a result undone here, and keeps one saved on another device", () => {
    const base = [sprint("2026-11-18", 6.0), sprint("2026-11-19", 9.9)];
    const account = [...base, sprint("2026-11-21", 5.8)];
    expect(replayResults(football, account, base, [sprint("2026-11-18", 6.0)])).toEqual([sprint("2026-11-18", 6.0), sprint("2026-11-21", 5.8)]);
  });

  it("doesn't remove the other copy of a result when an undo is replayed twice", () => {
    const base = [sprint("2026-11-18", 6.0), sprint("2026-11-18", 6.0)];
    const here = [sprint("2026-11-18", 6.0)];
    const account = replayResults(football, base, base, here);
    expect(account).toEqual(here);
    expect(replayResults(football, account, base, here)).toEqual(here);
  });
});
