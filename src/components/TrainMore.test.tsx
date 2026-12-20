// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { nextSkill } from "../lib/progress";
import { xpLevel } from "../lib/xp";
import type { XpState } from "../lib/useXp";
import { t } from "../i18n";
import { TrainMore } from "./TrainMore";

afterEach(cleanup);

const xp: XpState = {
  events: [],
  total: 0,
  level: xpLevel(0),
  reset: () => {},
  recordPassDay: () => {},
  mastery: {},
  recordPass: () => {},
  retest: () => "notPassed",
  earned: [],
  recordPlay: () => {},
};

function show(over: Partial<Parameters<typeof TrainMore>[0]> = {}) {
  const handlers = { onToggleMore: vi.fn(), onToggleTrained: vi.fn(), onOpenAreas: vi.fn(), onOpenToday: vi.fn(), onOpenSkill: vi.fn() };
  render(
    <TrainMore
      tree={football}
      xp={xp}
      done={new Set()}
      plan={{ days: [], unplaced: [] }}
      ticks={new Set()}
      sessions={[]}
      today="2026-12-16"
      suggested={nextSkill(football, new Set())}
      hasLevels
      playerLevelId={null}
      practiceDays={[]}
      streakSince={null}
      streak={0}
      trainedToday={false}
      treeName="Football"
      open
      {...handlers}
      {...over}
    />,
  );
  return handlers;
}

describe("TrainMore", () => {
  it("opens the area switcher from the area pill", () => {
    const { onOpenAreas } = show();
    fireEvent.click(screen.getByRole("button", { name: t.areas.change("Football") }));
    expect(onOpenAreas).toHaveBeenCalledTimes(1);
  });

  it("shows no practice bar or trained button before a level is chosen", () => {
    show();
    expect(screen.queryByRole("region", { name: t.practice.label })).toBeNull();
    expect(screen.queryByRole("button", { name: t.practice.train })).toBeNull();
  });

  it("shows the practice bar and the trained button once a level is chosen, and toggles training", () => {
    const { onToggleTrained } = show({ playerLevelId: football.playerLevels![0].id });
    expect(screen.getByRole("region", { name: t.practice.label })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.practice.train }));
    expect(onToggleTrained).toHaveBeenCalledTimes(1);
  });

  it("offers no practice controls for a tree without levels", () => {
    show({ hasLevels: false, playerLevelId: "x" });
    expect(screen.queryByRole("region", { name: t.practice.label })).toBeNull();
  });
});
