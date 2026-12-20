// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { loadSessions } from "../lib/sessions";
import { useSessions } from "./useSessions";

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

const [a, b] = football.skills;
const DAY = "2026-12-14";

describe("useSessions", () => {
  it("starts empty and reads back the skills set for a day", () => {
    const { result } = renderHook(() => useSessions(football));
    expect(result.current.sessions).toEqual([]);
    expect(result.current.on(DAY)).toEqual([]);
    act(() => result.current.set(DAY, [a.id, b.id]));
    expect(result.current.on(DAY).sort()).toEqual([a.id, b.id].sort());
    expect(loadSessions(football)).toHaveLength(2);
  });

  it("replaces a day's skills and drops the day when none are left", () => {
    const { result } = renderHook(() => useSessions(football));
    act(() => result.current.set(DAY, [a.id, b.id]));
    act(() => result.current.set(DAY, [a.id]));
    expect(result.current.on(DAY)).toEqual([a.id]);
    act(() => result.current.set(DAY, []));
    expect(result.current.sessions).toEqual([]);
  });

  it("clears and replaces the whole list", () => {
    const { result } = renderHook(() => useSessions(football));
    act(() => result.current.replace([{ date: DAY, skillId: a.id }]));
    expect(loadSessions(football)).toHaveLength(1);
    act(() => result.current.clear());
    expect(loadSessions(football)).toEqual([]);
  });

  it("shows sessions another tab saved, keeping the same array when nothing changed", () => {
    const { result } = renderHook(() => useSessions(football));
    const before = result.current.sessions;
    act(() => void window.dispatchEvent(new Event("storage")));
    expect(result.current.sessions).toBe(before);
    store.set(`skill-tree:${football.id}:sessions`, JSON.stringify([{ date: DAY, skillId: a.id }]));
    act(() => void window.dispatchEvent(new Event("storage")));
    expect(result.current.sessions).toHaveLength(1);
  });
});
