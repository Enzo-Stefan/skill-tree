// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { en } from "../i18n/en";
import { es } from "../i18n/es";
import type { NextTier } from "../lib/mastery";
import type { Tree } from "../types";
import { SkillPanel } from "./SkillPanel";
import { isRunnable } from "./testRun";

afterEach(cleanup);

const ANY_LINE = /to reach (silver|gold)\.|unlocks at|can't go further/;

function panel(tree: Tree, nextTier: NextTier | null, levelStep: number, passed = true, onRetest: (() => void) | null = vi.fn(), atTopStep = false) {
  const skill = tree.skills.find((s) => isRunnable(s.check))!;
  render(
    <SkillPanel
      tree={tree}
      done={new Set(passed ? [...skill.requires, skill.id] : skill.requires)}
      skillId={skill.id}
      onComplete={vi.fn()}
      onRetest={onRetest ?? undefined}
      onUndo={vi.fn()}
      nextTier={nextTier}
      levelStep={levelStep}
      atTopStep={atTopStep}
      playerLevelName={null}
      target={null}
      onChangeLevel={vi.fn()}
    />,
  );
}

describe("the next tier line", () => {
  it("names the level that unlocks it", () => {
    panel(football, { tier: "silver", step: 5 }, 4);
    expect(screen.getByText(en.panel.tierLater.silver("Intermediate 1"))).toBeTruthy();
  });

  it("asks for another pass once the level is reached", () => {
    panel(football, { tier: "gold", step: 9 }, 9);
    const line = screen.getByText(en.panel.tierNow.gold);
    expect(line).toBeTruthy();
  });

  it("is left out when there is no next tier", () => {
    panel(football, null, 16);
    expect(screen.queryByText(ANY_LINE)).toBeNull();
  });

  it("says a skill held at the top step cannot go further", () => {
    panel(football, null, 16, true, vi.fn(), true);
    expect(screen.getByText(en.panel.tierTop)).toBeTruthy();
    expect(screen.queryByRole("button", { name: en.testMode.open })).toBeNull();
  });

  it("is left out on a skill not passed", () => {
    panel(football, { tier: "silver", step: 5 }, 9, false);
    expect(screen.queryByText(ANY_LINE)).toBeNull();
  });

  it("is left out when the skill cannot be retested here", () => {
    panel(football, { tier: "silver", step: 5 }, 4, true, null);
    expect(screen.queryByText(ANY_LINE)).toBeNull();
  });

  it("is left out when the step has no level name in a shorter tree", () => {
    const threeLevels: Tree = { ...football, playerLevels: football.playerLevels!.slice(0, 3) };
    panel(threeLevels, { tier: "gold", step: 13 }, 4);
    expect(screen.queryByText(ANY_LINE)).toBeNull();
  });

  it("has Spanish text for both tiers", () => {
    expect(es.panel.tierTop).not.toBe(en.panel.tierTop);
    for (const tier of ["silver", "gold"] as const) {
      expect(es.panel.tierNow[tier]).not.toBe(en.panel.tierNow[tier]);
      expect(es.panel.tierLater[tier]("Intermedio 1")).toContain("Intermedio 1");
      expect(es.panel.tierLater[tier]("X")).not.toBe(en.panel.tierLater[tier]("X"));
    }
  });

  it("is left out in a tree without player levels", () => {
    panel(weights, { tier: "silver", step: 5 }, 0);
    expect(screen.queryByText(ANY_LINE)).toBeNull();
  });
});

describe("a skill held at the top step", () => {
  const timed = football.skills.find((s) => s.check?.kind === "time" && !s.check.perSide && s.targets)!;

  function held(skill: (typeof football.skills)[number], atTopStep = true) {
    const spies = { onRetest: vi.fn(), onComplete: vi.fn(), add: vi.fn(() => null) };
    render(
      <SkillPanel
        tree={football}
        done={new Set([...skill.requires, skill.id])}
        skillId={skill.id}
        onComplete={spies.onComplete}
        onRetest={spies.onRetest}
        onUndo={vi.fn()}
        atTopStep={atTopStep}
        results={{ results: [], add: spies.add, remove: vi.fn(), clear: vi.fn(), replace: vi.fn() }}
        timeLimit={1000}
        playerLevelName={null}
        target={null}
        onChangeLevel={vi.fn()}
      />,
    );
    return spies;
  }

  it("records a new time without passing the skill again", () => {
    vi.useFakeTimers();
    try {
      const spies = held(timed);
      expect(screen.queryByRole("button", { name: en.testMode.open })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: en.testMode.timeAgain }));
      const check = timed.check!;
      const runs = check.kind === "time" ? (check.tries ?? check.reps ?? 1) : 1;
      for (let i = 0; i < runs; i++) {
        fireEvent.click(screen.getByRole("button", { name: en.testMode.start }));
        act(() => void vi.advanceTimersByTime(3000));
        fireEvent.click(screen.getByRole("button", { name: en.testMode.stop }));
        if (screen.queryByRole("button", { name: en.testMode.saveTime(en.testMode.seconds(3)) })) break;
      }
      expect(screen.queryByRole("button", { name: en.testMode.markPassed })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: en.testMode.saveTime(en.testMode.seconds(3)) }));
      expect(spies.add).toHaveBeenCalledWith(timed.id, 3);
      expect(spies.onRetest).not.toHaveBeenCalled();
      expect(spies.onComplete).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps Start test below the top step", () => {
    held(timed, false);
    expect(screen.getByRole("button", { name: en.testMode.open })).toBeTruthy();
    expect(screen.queryByRole("button", { name: en.testMode.timeAgain })).toBeNull();
  });

  it.each([
    ["an untimed skill", football.skills.find((s) => isRunnable(s.check) && s.check.kind !== "time")!],
    ["a timed skill with sides, which saves no time", football.skills.find((s) => s.check?.kind === "time" && s.check.perSide)!],
  ])("offers no run for %s", (_, skill) => {
    held(skill);
    expect(screen.getByText(en.panel.tierTop)).toBeTruthy();
    expect(screen.queryByRole("button", { name: en.testMode.open })).toBeNull();
    expect(screen.queryByRole("button", { name: en.testMode.timeAgain })).toBeNull();
  });
});
