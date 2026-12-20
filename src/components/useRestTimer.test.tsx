// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useRestTimer } from "./useRestTimer";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useRestTimer", () => {
  it("is idle until started", () => {
    const { result } = renderHook(() => useRestTimer());
    expect(result.current).toMatchObject({ left: null, over: false, total: 0, startedAt: null });
  });

  it("counts down the seconds left and remembers the total and start time", () => {
    const { result } = renderHook(() => useRestTimer());
    const start = Date.now();
    act(() => result.current.start(30));
    expect(result.current.left).toBe(30);
    expect(result.current.total).toBe(30);
    expect(result.current.startedAt).toBe(start);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(result.current.left).toBe(20);
  });

  it("flags the rest as over when it ends, then clears the flag after a few seconds", () => {
    const { result } = renderHook(() => useRestTimer());
    act(() => result.current.start(5));
    act(() => void vi.advanceTimersByTime(5_500));
    expect(result.current.left).toBeNull();
    expect(result.current.over).toBe(true);
    expect(result.current.startedAt).toBeNull();
    act(() => void vi.advanceTimersByTime(4_100));
    expect(result.current.over).toBe(false);
  });

  it("stops and clears everything when skipped", () => {
    const { result } = renderHook(() => useRestTimer());
    act(() => result.current.start(30));
    act(() => result.current.skip());
    expect(result.current).toMatchObject({ left: null, over: false, startedAt: null });
    act(() => void vi.advanceTimersByTime(40_000));
    expect(result.current.over).toBe(false);
  });

  it("restarts cleanly: starting again clears the over flag and uses the new length", () => {
    const { result } = renderHook(() => useRestTimer());
    act(() => result.current.start(2));
    act(() => void vi.advanceTimersByTime(2_500));
    expect(result.current.over).toBe(true);
    act(() => result.current.start(60));
    expect(result.current.over).toBe(false);
    expect(result.current.left).toBe(60);
    expect(result.current.total).toBe(60);
  });
});
