// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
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
