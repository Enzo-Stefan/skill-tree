// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { CELEBRATION_MS, passCelebration, type Celebration } from "../lib/celebration";
import { t } from "../i18n";
import { CelebrationBurst } from "./CelebrationBurst";
import { SkillTree } from "./SkillTree";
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

function tree(done: Set<string>, celebration: Celebration | null = null) {
  return <SkillTree tree={football} done={done} selectedId="" onSelect={vi.fn()} branchId={null} phone nextId={null} scrollTo={null} celebration={celebration} />;
}
const effects = (el: HTMLElement) => el.querySelectorAll(".fx-done, .fx-unlock, .rail-grow").length;

describe("SkillTree celebration", () => {
  it("does not animate on load, when progress arrives by sync, on undo or on a re-render", () => {
    const view = render(tree(new Set()));
    expect(effects(view.container)).toBe(0);
    view.rerender(tree(new Set([start.id])));
    expect(effects(view.container)).toBe(0);
    view.rerender(tree(new Set([start.id])));
    view.rerender(tree(new Set()));
    expect(effects(view.container)).toBe(0);
  });

  it("pops the passed skill and lights the ones it unlocked", () => {
    const view = render(tree(new Set([start.id]), pass));
    expect(view.container.querySelector(".fx-done")?.getAttribute("data-skill-id")).toBe(start.id);
    const lit = [...view.container.querySelectorAll(".fx-unlock")].map((el) => el.getAttribute("data-skill-id"));
    expect(lit.sort()).toEqual([...pass.unlocked].sort());
  });
});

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

  it("goes when the skill stops being passed, and stays gone after dismiss", () => {
    const hook = renderHook((done: Set<string>) => useCelebration(done), { initialProps: passed });
    act(() => hook.result.current.celebrate(pass));
    hook.rerender(new Set());
    expect(hook.result.current.celebration).toBeNull();
    act(() => hook.result.current.dismiss());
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
