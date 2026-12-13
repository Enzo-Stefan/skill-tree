// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { t } from "../i18n";
import { TestMode } from "./TestMode";
import { isRunnable } from "./testRun";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const line = () => document.querySelector<HTMLElement>(".timer-line")!;
const bar = () => line().firstElementChild as HTMLElement;

describe("the line under the test clock", () => {
  it("is hidden from screen readers, animates while running and freezes where the run stopped", () => {
    vi.useFakeTimers();
    const skill = weights.skills.find((s) => s.id === "cr1")!;
    if (!isRunnable(skill.check)) throw new Error("cr1 has a clock");
    render(<TestMode skill={skill} check={skill.check} limit={null} canPass onPassed={() => {}} onClose={() => {}} />);

    expect(line().getAttribute("aria-hidden")).toBe("true");
    expect(line().dataset.phase).toBe("idle");
    expect(bar().style.transform).toBe("scaleX(1)");

    fireEvent.click(screen.getByRole("button", { name: t.testMode.start }));
    expect(line().dataset.phase).toBe("running");
    expect(bar().style.animationDuration).toBe("60s");

    act(() => vi.advanceTimersByTime(15_000));
    fireEvent.click(screen.getByRole("button", { name: t.testMode.giveUp }));
    expect(line().dataset.phase).toBe("frozen");
    expect(bar().style.transform).toBe("scaleX(0.75)");
  });
});

describe("the line under a stopwatch with a limit", () => {
  const skill = football.skills.find((s) => s.check?.kind === "time" && s.check.under === 15 && !s.check.perSide)!;

  function run(seconds: number) {
    vi.useFakeTimers();
    if (!isRunnable(skill.check)) throw new Error("needs a clock");
    render(<TestMode skill={skill} check={skill.check} limit={15} canPass onPassed={() => {}} onClose={() => {}} />);
    expect(line().dataset.mode).toBe("fill");
    expect(bar().style.transform).toBe("scaleX(0)");
    fireEvent.click(screen.getByRole("button", { name: t.testMode.start }));
    expect(bar().style.animationDuration).toBe("15s");
    act(() => vi.advanceTimersByTime(seconds * 1000));
  }
  const stop = () => fireEvent.click(screen.getByRole("button", { name: t.testMode.stop }));

  it("freezes at the recorded time when stopped under the limit", () => {
    run(6);
    expect(line().hasAttribute("data-over")).toBe(false);
    stop();
    act(() => vi.advanceTimersByTime(5_000));
    expect(line().dataset.phase).toBe("frozen");
    expect(bar().style.transform).toBe("scaleX(0.4)");
    expect(line().hasAttribute("data-over")).toBe(false);
  });

  it("turns over at the limit and stays full and over after the stop", () => {
    run(20);
    expect(line().dataset.over).toBe("true");
    stop();
    expect(line().dataset.phase).toBe("frozen");
    expect(bar().style.transform).toBe("scaleX(1)");
    expect(line().dataset.over).toBe("true");
  });
});
