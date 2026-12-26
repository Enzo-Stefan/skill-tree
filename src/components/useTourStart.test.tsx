// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { useTourStart } from "./useTourStart";

const mocks = vi.hoisted(() => ({ used: false }));
vi.mock("../auth/client", () => ({ loadSupabase: async () => ({}) }));
vi.mock("../lib/cloud", () => ({ hasCloudProgress: async () => mocks.used }));

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  mocks.used = false;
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

function run(over: Partial<Parameters<typeof useTourStart>[0]> = {}) {
  const setTourDue = vi.fn();
  const setTourStep = vi.fn();
  const props = { userId: null, authLoading: false, cloudStatus: "off", hasPlayed: false, tourDue: true, setTourDue, tourStep: null, setTourStep, onFirstScreen: true, ...over };
  renderHook(() => useTourStart(props));
  return { setTourDue, setTourStep };
}

describe("useTourStart", () => {
  it("starts the tutorial for a guest on the untouched first screen and marks it seen", () => {
    const { setTourDue, setTourStep } = run();
    expect(setTourStep).toHaveBeenCalledWith(0);
    expect(setTourDue).toHaveBeenCalledWith(false);
    expect([...store.keys()].some((k) => k.includes("tutorial"))).toBe(true);
  });

  it("waits while a dialog is open or the player is not on the first screen", () => {
    expect(run({ onFirstScreen: false }).setTourStep).not.toHaveBeenCalled();
  });

  it("waits while the account is still loading", () => {
    expect(run({ authLoading: true }).setTourStep).not.toHaveBeenCalled();
  });

  it("never starts for someone who has already played, and clears the due flag", () => {
    const { setTourDue, setTourStep } = run({ hasPlayed: true });
    expect(setTourStep).not.toHaveBeenCalled();
    expect(setTourDue).toHaveBeenCalledWith(false);
  });

  it("starts for a signed-in account with no saved progress once the cloud is ready", async () => {
    const { setTourStep } = run({ userId: "u1", cloudStatus: "ready" });
    await waitFor(() => expect(setTourStep).toHaveBeenCalledWith(0));
  });

  it("skips the tutorial for a signed-in account that already has progress", async () => {
    mocks.used = true;
    const { setTourDue, setTourStep } = run({ userId: "u1", cloudStatus: "ready" });
    await waitFor(() => expect(setTourDue).toHaveBeenCalledWith(false));
    expect(setTourStep).not.toHaveBeenCalled();
  });
});
