// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { football } from "../data/football";
import { exerciseDifficulty, exerciseMinutes, sessionEstimate } from "../lib/missions";
import { t } from "../i18n";
import { TrainingScreen } from "./TrainingScreen";
import { usePlan } from "./usePlan";

afterEach(cleanup);

describe("estimated time and difficulty on the Training screen (#126 item 2)", () => {
  const today = "2026-11-26";

  function setup() {
    const { result } = renderHook(() => usePlan(football, new Set(["root"]), "beginner", today));
    const day = result.current.plan.days.find((d) => d.date === today)!;
    expect(day.items.length).toBeGreaterThan(0);
    render(<TrainingScreen tree={football} state={result.current} levelId="beginner" today={today} practiceDays={[]} onFinish={() => {}} onPickSkill={() => {}} allDone={false} onOpenProgress={() => {}} />);
    return day;
  }

  it("shows a difficulty for each session and an estimate for each exercise, worked out from the routine", () => {
    const day = setup();
    const estimates = document.querySelectorAll(".routine-est");
    const exerciseCount = day.items.reduce((n, it) => n + football.skills.find((s) => s.id === it.skillId)!.routine!.exercises.length, 0);
    expect(estimates.length).toBe(day.items.length + exerciseCount);
    const item = day.items[0]!;
    const routine = football.skills.find((s) => s.id === item.skillId)!.routine!;
    const est = sessionEstimate(routine, "beginner", item.heavy);
    expect(screen.getAllByText(t.training.sessionLevel(t.training.difficulty[est.difficulty])).length).toBeGreaterThan(0);
    const ex = routine.exercises[0]!;
    const minutes = exerciseMinutes(ex, "beginner");
    expect(screen.getAllByText(t.training.estimate(minutes, t.training.difficulty[exerciseDifficulty(minutes)])).length).toBeGreaterThan(0);
  });

  it("labels every session and exercise with exactly its own estimate, in order", () => {
    const day = setup();
    const expected = day.items.flatMap((item) => {
      const routine = football.skills.find((s) => s.id === item.skillId)!.routine!;
      const session = t.training.sessionLevel(t.training.difficulty[sessionEstimate(routine, "beginner", item.heavy).difficulty]);
      const exercises = routine.exercises.map((ex) => {
        const minutes = exerciseMinutes(ex, "beginner");
        return t.training.estimate(minutes, t.training.difficulty[exerciseDifficulty(minutes)]);
      });
      return [session, ...exercises];
    });
    expect([...document.querySelectorAll(".routine-est")].map((el) => el.textContent)).toEqual(expected);
  });

  it("shows a draining line with the rest timer, and removes it on skip", () => {
    setup();
    expect(document.querySelector(".timer-line")).toBeNull();
    fireEvent.click(document.querySelector(".rest-btn")!);
    const line = document.querySelector<HTMLElement>(".timer-line")!;
    expect(line.getAttribute("aria-hidden")).toBe("true");
    expect(line.dataset.mode).toBe("drain");
    expect(line.dataset.phase).toBe("running");
    const bar = line.firstElementChild as HTMLElement;
    expect(bar.style.animationDuration).toMatch(/^\d+s$/);
    expect(bar.style.getPropertyValue("--timer-steps")).toBe(bar.style.animationDuration.replace("s", ""));
    fireEvent.click(screen.getByRole("button", { name: t.training.skipRest }));
    expect(document.querySelector(".timer-line")).toBeNull();
  });

  it("runs the rest line for the rest's length from its start, without restarting as the clock ticks", () => {
    vi.useFakeTimers();
    try {
      const day = setup();
      const exercise = day.items
        .flatMap((item) => football.skills.find((s) => s.id === item.skillId)!.routine!.exercises)
        .find((ex) => ex.restSeconds > 0)!;
      const seconds = exercise.restSeconds;
      fireEvent.click(document.querySelector(".rest-btn")!);
      const bar = document.querySelector<HTMLElement>(".timer-line-bar")!;
      expect(bar.style.animationDuration).toBe(`${seconds}s`);
      expect(bar.style.animationDelay).toBe("0s");
      expect(document.querySelector(".rest-time")!.textContent).toBe(String(seconds));

      act(() => vi.advanceTimersByTime(3_000));
      expect(document.querySelector(".rest-time")!.textContent).toBe(String(seconds - 3));
      expect(document.querySelector(".timer-line-bar")).toBe(bar);
      expect(bar.style.animationDuration).toBe(`${seconds}s`);
      expect(bar.style.animationDelay).toBe("0s");
    } finally {
      vi.useRealTimers();
    }
  });
});
