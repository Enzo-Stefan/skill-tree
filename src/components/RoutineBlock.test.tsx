// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { weights } from "../data/weights";
import { t } from "../i18n";
import { RoutineBlock } from "./RoutineBlock";

afterEach(cleanup);

const routine = weights.skills.find((s) => s.routine)!.routine!;

function show(props: Partial<Parameters<typeof RoutineBlock>[0]> = {}) {
  const onToggleAdd = vi.fn();
  render(<RoutineBlock routine={routine} levelId={null} inPlanAlready={false} canPlan added={false} onToggleAdd={onToggleAdd} {...props} />);
  return { onToggleAdd };
}

describe("RoutineBlock", () => {
  it("lists the warm-up, every exercise and the cool-down", () => {
    show();
    expect(screen.getByText(routine.warmUp, { exact: false })).toBeTruthy();
    expect(screen.getByText(routine.coolDown, { exact: false })).toBeTruthy();
    expect(document.querySelectorAll(".routine-list li")).toHaveLength(routine.exercises.length);
    expect(screen.getByText(routine.exercises[0].name)).toBeTruthy();
  });

  it("adds to and removes from the plan with a pressed-state button", () => {
    const { onToggleAdd } = show();
    fireEvent.click(screen.getByRole("button", { name: t.training.addToPlan }));
    expect(onToggleAdd).toHaveBeenCalledTimes(1);
    cleanup();
    show({ added: true });
    const remove = screen.getByRole("button", { name: t.training.removeFromPlan });
    expect(remove.getAttribute("aria-pressed")).toBe("true");
  });

  it("says the skill is already in the plan instead of offering a button", () => {
    show({ inPlanAlready: true });
    expect(screen.getByText(t.training.inPlan)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers no plan control when the skill cannot be planned", () => {
    show({ canPlan: false });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(t.training.inPlan)).toBeNull();
  });
});
