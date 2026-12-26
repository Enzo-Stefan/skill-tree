// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { weights } from "../data/weights";
import { loadLiftLog } from "../lib/lifts";
import { useLiftLog } from "./useLiftLog";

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

const lift = weights.skills.find((s) => s.logWeight)!.id;

describe("useLiftLog", () => {
  it("starts empty and saves a logged lift, flagging the first as a best", () => {
    const { result } = renderHook(() => useLiftLog(weights));
    expect(result.current.log).toEqual([]);
    let logged: ReturnType<typeof result.current.add> = null;
    act(() => void (logged = result.current.add(lift, 60)));
    expect(logged!.best).toBe(true);
    expect(result.current.log).toHaveLength(1);
    expect(loadLiftLog(weights)).toHaveLength(1);
  });

  it("only flags a heavier lift as a new best", () => {
    const { result } = renderHook(() => useLiftLog(weights));
    act(() => void result.current.add(lift, 60));
    let lighter: ReturnType<typeof result.current.add> = null;
    act(() => void (lighter = result.current.add(lift, 50)));
    expect(lighter!.best).toBe(false);
    let heavier: ReturnType<typeof result.current.add> = null;
    act(() => void (heavier = result.current.add(lift, 70)));
    expect(heavier!.best).toBe(true);
  });

  it("refuses a lift for a skill that does not log weight", () => {
    const { result } = renderHook(() => useLiftLog(weights));
    const other = weights.skills.find((s) => !s.logWeight)!.id;
    let logged: ReturnType<typeof result.current.add> = null;
    act(() => void (logged = result.current.add(other, 60)));
    expect(logged).toBeNull();
    expect(result.current.log).toEqual([]);
  });

  it("removes an entry, clears the log and replaces it", () => {
    const { result } = renderHook(() => useLiftLog(weights));
    let logged: ReturnType<typeof result.current.add> = null;
    act(() => void (logged = result.current.add(lift, 60)));
    act(() => result.current.remove(logged!.entry));
    expect(result.current.log).toEqual([]);
    act(() => result.current.replace([{ skillId: lift, date: "2026-12-01", kg: 40 }]));
    expect(loadLiftLog(weights)).toHaveLength(1);
    act(() => result.current.clear());
    expect(result.current.log).toEqual([]);
    expect(loadLiftLog(weights)).toEqual([]);
  });

  it("picks up entries another tab saved, and keeps the same array when nothing changed", () => {
    const { result } = renderHook(() => useLiftLog(weights));
    const before = result.current.log;
    act(() => void window.dispatchEvent(new Event("storage")));
    expect(result.current.log).toBe(before);
    store.set(`skill-tree:${weights.id}:lift-log`, JSON.stringify([{ skillId: lift, date: "2026-12-01", kg: 40 }]));
    act(() => void window.dispatchEvent(new Event("storage")));
    expect(result.current.log).toHaveLength(1);
  });
});
