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

  it("fills toward a time limit, turns red past it and freezes at the recorded time", () => {
    vi.useFakeTimers();
    const skill = football.skills.find((s) => s.check?.kind === "time" && s.check.under !== undefined)!;
    if (!isRunnable(skill.check)) throw new Error("a time skill has a clock");
    render(<TestMode skill={skill} check={skill.check} limit={20} canPass onPassed={() => {}} onClose={() => {}} />);

    expect(line().dataset.mode).toBe("fill");
    expect(bar().style.transform).toBe("scaleX(0)");

    fireEvent.click(screen.getByRole("button", { name: t.testMode.start }));
    expect(line().dataset.phase).toBe("running");
    expect(bar().style.animationDuration).toBe("20s");
    expect(line().dataset.over).toBeUndefined();

    act(() => vi.advanceTimersByTime(25_000));
    expect(line().dataset.over).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: t.testMode.stop }));
    expect(line().dataset.phase).toBe("frozen");
    expect(line().dataset.over).toBe("true");
    expect(bar().style.transform).toBe("scaleX(1)");
  });
});
