// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { loadResults, resultDirection } from "../lib/results";
import { useResults } from "./useResults";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    },
  });
});
afterEach(cleanup);

const timed = football.skills.find((s) => resultDirection(football, s) !== null)!;
const untimed = football.skills.find((s) => resultDirection(football, s) === null)!;
const better = resultDirection(football, timed)!;

describe("useResults", () => {
  it("saves a result and flags the first as a best", () => {
    const { result } = renderHook(() => useResults(football));
    let saved: ReturnType<typeof result.current.add> = null;
    act(() => void (saved = result.current.add(timed.id, 30)));
    expect(saved!.best).toBe(true);
    expect(result.current.results).toHaveLength(1);
    expect(loadResults(football)).toHaveLength(1);
  });

  it("flags only an improvement as a new best, in the direction that skill improves", () => {
    const { result } = renderHook(() => useResults(football));
    act(() => void result.current.add(timed.id, 30));
    const worse = better === "lower" ? 40 : 20;
    const improved = better === "lower" ? 20 : 40;
    let first: ReturnType<typeof result.current.add> = null;
    act(() => void (first = result.current.add(timed.id, worse)));
    expect(first!.best).toBe(false);
    let second: ReturnType<typeof result.current.add> = null;
    act(() => void (second = result.current.add(timed.id, improved)));
    expect(second!.best).toBe(true);
  });

  it("refuses a result for a skill that has no measurable target", () => {
    const { result } = renderHook(() => useResults(football));
    let saved: ReturnType<typeof result.current.add> = null;
    act(() => void (saved = result.current.add(untimed.id, 30)));
    expect(saved).toBeNull();
    expect(result.current.results).toEqual([]);
  });

  it("removes, clears and replaces results", () => {
    const { result } = renderHook(() => useResults(football));
    let saved: ReturnType<typeof result.current.add> = null;
    act(() => void (saved = result.current.add(timed.id, 30)));
    act(() => result.current.remove(saved!.result));
    expect(result.current.results).toEqual([]);
    act(() => result.current.replace([{ skillId: timed.id, date: "2026-12-01", value: 25 }]));
    expect(loadResults(football)).toHaveLength(1);
    act(() => result.current.clear());
    expect(loadResults(football)).toEqual([]);
  });
});
