// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useState } from "react";
import type { Tab } from "../components/tabs";
import { hasStoredStage, loadShowAll, loadStageHigh } from "./stage";
import { useStage } from "./useStage";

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

function run(over: Partial<Parameters<typeof useStage>[0]> = {}, startTab: Tab = "train") {
  return renderHook((props: { passed: number }) => {
    const [tab, setTab] = useState<Tab>(startTab);
    const stage = useStage({
      accountId: null,
      authLoading: false,
      cloudStatus: "off",
      hasLeaderboard: true,
      passed: props.passed,
      hasLevel: false,
      initialActivity: () => false,
      tab,
      setTab,
      ...over,
    });
    return { ...stage, tab };
  }, { initialProps: { passed: 0 } });
}

describe("useStage", () => {
  it("starts a new player at stage 0 with Train and Menu only", () => {
    const { result } = run();
    expect(result.current.stage).toBe(0);
    expect(result.current.tabs).toEqual(["train", "menu"]);
    expect(result.current.barFresh).toEqual([]);
  });

  it("unlocks Progress as skills are passed and flags it as new", () => {
    const { result, rerender } = run();
    rerender({ passed: 3 });
    expect(result.current.stage).toBeGreaterThanOrEqual(2);
    expect(result.current.tabs).toContain("progress");
    expect(result.current.barFresh).toContain("progress");
    expect(loadStageHigh(null)).toBe(result.current.stage);
  });

  it("never locks a tab again once it was unlocked", () => {
    const { result, rerender } = run();
    rerender({ passed: 6 });
    const high = result.current.stage;
    rerender({ passed: 0 });
    expect(result.current.stage).toBe(high);
  });

  it("counts earlier activity as a full stage, so a returning player is not treated as new", () => {
    const { result } = run({ initialActivity: () => true });
    expect(result.current.tabs).toContain("progress");
  });

  it("shows every tab with show-all on, without flagging anything new, and saves the choice", () => {
    const { result } = run();
    act(() => result.current.chooseShowAll(true));
    expect(result.current.tabs).toContain("progress");
    expect(result.current.barFresh).toEqual([]);
    expect(loadShowAll(null)).toBe(true);
  });

  it("reveals a tab on demand and marks it fresh only when asked", () => {
    const { result } = run();
    act(() => result.current.reveal("plan", true));
    expect(result.current.freshTabs.length).toBeGreaterThan(0);
    expect(result.current.stage).toBeGreaterThan(0);
  });

  it("returns to Train when the current tab is not unlocked", () => {
    const { result } = run({}, "progress");
    expect(result.current.tab).toBe("train");
  });
});

describe("useStage with an account", () => {
  const account = { accountId: "u1" };

  it("does not save a stage when the first cloud sync failed, so activity that syncs in later still counts", () => {
    const { result, rerender } = renderHook((props: { passed: number; cloudStatus: string; activity: boolean }) => {
      const [tab, setTab] = useState<Tab>("train");
      return useStage({
        ...account,
        authLoading: false,
        cloudStatus: props.cloudStatus,
        hasLeaderboard: true,
        passed: props.passed,
        hasLevel: false,
        initialActivity: () => false,
        tab,
        setTab,
      });
    }, { initialProps: { passed: 0, cloudStatus: "loading", activity: false } });
    rerender({ passed: 0, cloudStatus: "error", activity: false });
    expect(hasStoredStage("u1")).toBe(false);
    expect(loadStageHigh("u1")).toBe(0);
    expect(result.current.tabs).toEqual(["train", "menu"]);
    rerender({ passed: 4, cloudStatus: "ready", activity: false });
    expect(hasStoredStage("u1")).toBe(true);
    expect(result.current.tabs).toContain("progress");
  });

  it("applies the account's Show all choice even when the first cloud sync failed", () => {
    store.set("skill-tree:show-all:u1", "1");
    const { result, rerender } = renderHook((props: { cloudStatus: string; accountId: string | null }) => {
      const [tab, setTab] = useState<Tab>("train");
      return useStage({
        ...account,
        accountId: props.accountId,
        authLoading: false,
        cloudStatus: props.cloudStatus,
        hasLeaderboard: true,
        passed: 0,
        hasLevel: false,
        initialActivity: () => false,
        tab,
        setTab,
      });
    }, { initialProps: { cloudStatus: "off", accountId: null as string | null } });
    expect(result.current.showAll).toBe(false);
    rerender({ cloudStatus: "error", accountId: "u1" });
    expect(result.current.showAll).toBe(true);
    expect(result.current.tabs).toContain("progress");
  });

  it("seeds the stage once the cloud sync succeeds", () => {
    const { result, rerender } = renderHook((props: { cloudStatus: string }) => {
      const [tab, setTab] = useState<Tab>("train");
      return useStage({ ...account, authLoading: false, cloudStatus: props.cloudStatus, hasLeaderboard: true, passed: 3, hasLevel: false, initialActivity: () => false, tab, setTab });
    }, { initialProps: { cloudStatus: "loading" } });
    expect(hasStoredStage("u1")).toBe(false);
    rerender({ cloudStatus: "ready" });
    expect(hasStoredStage("u1")).toBe(true);
    expect(result.current.stage).toBeGreaterThanOrEqual(2);
  });
});
