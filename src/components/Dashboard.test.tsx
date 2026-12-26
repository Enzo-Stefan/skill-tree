// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { nextSkill } from "../lib/progress";
import { xpLevel } from "../lib/xp";
import type { XpState } from "../lib/useXp";
import { t } from "../i18n";
import { Dashboard } from "./Dashboard";

afterEach(cleanup);

const TODAY = "2026-12-16";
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

function show(done: Set<string>) {
  const onOpenSkill = vi.fn();
  const onOpenToday = vi.fn();
  render(
    <Dashboard
      tree={football}
      xp={xp}
      done={done}
      plan={{ days: [], unplaced: [] }}
      ticks={new Set()}
      sessions={[]}
      today={TODAY}
      rank="Rookie"
      suggested={nextSkill(football, done)}
      onOpenSkill={onOpenSkill}
      onOpenToday={onOpenToday}
    />,
  );
  return { onOpenSkill, onOpenToday };
}

describe("Dashboard", () => {
  it("says what to do first when nothing is planned or passed, and offers no Continue button", () => {
    show(new Set());
    expect(screen.getByText(t.dashboard.noMissions)).toBeTruthy();
    expect(screen.getByText(t.dashboard.recentEmpty)).toBeTruthy();
    expect(screen.queryByRole("button", { name: new RegExp(t.dashboard.continue) })).toBeNull();
    expect(screen.getByRole("progressbar", { name: t.dashboard.football }).getAttribute("aria-valuenow")).toBe("0");
  });

  it("shows the rank and the overall count for a player with passed skills", () => {
    const first = football.skills.find((s) => s.requires.length === 0)!;
    show(new Set([first.id]));
    expect(screen.getByText(t.dashboard.rank("Rookie"))).toBeTruthy();
    expect(screen.getAllByText(t.dashboard.skillsDone(1, football.skills.length)).length).toBeGreaterThan(0);
    expect(screen.getByRole("progressbar", { name: t.dashboard.football }).getAttribute("aria-valuenow")).toBe("1");
  });

  it("opens the next skill from Continue when there is no session planned", () => {
    const first = football.skills.find((s) => s.requires.length === 0)!;
    const done = new Set([first.id]);
    const { onOpenSkill, onOpenToday } = show(done);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(t.dashboard.continue) }));
    expect(onOpenSkill).toHaveBeenCalledWith(nextSkill(football, done));
    expect(onOpenToday).not.toHaveBeenCalled();
  });
});
