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

function show(done: Set<string>, plan: Parameters<typeof Dashboard>[0]["plan"] = { days: [], unplaced: [] }) {
  const onOpenSkill = vi.fn();
  const onOpenToday = vi.fn();
  render(
    <Dashboard
      tree={football}
      xp={xp}
      done={done}
      plan={plan}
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
    expect(screen.queryByRole("button", { name: new RegExp(t.dashboard.todaySession) })).toBeNull();
    expect(screen.getByRole("progressbar", { name: t.dashboard.football }).getAttribute("aria-valuenow")).toBe("0");
  });

  it("shows the rank and the overall count for a player with passed skills", () => {
    const first = football.skills.find((s) => s.requires.length === 0)!;
    show(new Set([first.id]));
    expect(screen.getByText(t.dashboard.rank("Rookie"))).toBeTruthy();
    expect(screen.getAllByText(t.dashboard.skillsDone(1, football.skills.length)).length).toBeGreaterThan(0);
    expect(screen.getByRole("progressbar", { name: t.dashboard.football }).getAttribute("aria-valuenow")).toBe("1");
  });

  it("leaves the next skill to the button above the areas when no session is planned", () => {
    show(new Set(["root"]));
    expect(document.querySelector(".dash-continue")).toBeNull();
  });

  it("opens today's plan from the session button", () => {
    const skill = football.skills.find((s) => s.routine)!;
    const { onOpenToday } = show(new Set(["root"]), { days: [{ date: TODAY, rest: false, items: [{ skillId: skill.id, minutes: 15, heavy: false }], minutes: 15 }], unplaced: [] });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(t.dashboard.todaySession) }));
    expect(onOpenToday).toHaveBeenCalled();
  });
});
