// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { CELEBRATION_MS, passCelebration } from "../lib/celebration";
import { t } from "../i18n";
import { CelebrationBurst } from "./CelebrationBurst";
import { useCelebration } from "./useCelebration";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const start = football.skills.find((s) => s.requires.length === 0)!;
const pass = passCelebration(football, new Set(), start.id)!;

describe("useCelebration", () => {
  const passed = new Set([start.id]);

  it("starts empty and dismisses itself", () => {
    vi.useFakeTimers();
    const hook = renderHook(() => useCelebration(passed));
    expect(hook.result.current.celebration).toBeNull();
    act(() => hook.result.current.celebrate(pass));
    expect(hook.result.current.celebration?.skillId).toBe(start.id);
    act(() => vi.advanceTimersByTime(CELEBRATION_MS));
    expect(hook.result.current.celebration).toBeNull();
  });

  it("goes when the skill stops being passed, and does not come back with it", () => {
    const hook = renderHook((done: Set<string>) => useCelebration(done), { initialProps: passed });
    act(() => hook.result.current.celebrate(pass));
    hook.rerender(new Set());
    expect(hook.result.current.celebration).toBeNull();
    hook.rerender(passed);
    expect(hook.result.current.celebration).toBeNull();
  });
});

describe("CelebrationBurst", () => {
  it("shows nothing for a plain pass", () => {
    expect(render(<CelebrationBurst celebration={pass} />).container.innerHTML).toBe("");
  });

  it("shows a branch and a rank, hidden from screen readers", () => {
    const view = render(<CelebrationBurst celebration={{ ...pass, branch: "Passing", rank: "Pro" }} />);
    const box = view.container.querySelector(".celebration")!;
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(box.textContent).toBe(`${t.celebration.rank}Pro${t.celebration.branch}Passing`);
    expect(box.querySelector("button, a, [role]")).toBeNull();
  });
});
