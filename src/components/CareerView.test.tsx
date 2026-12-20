// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { football } from "../data/football";
import { missionKey, passDayKey, skillPassKey } from "../lib/xp";
import { language, t } from "../i18n";
import type { RatingSnapshot } from "../lib/ratingHistory";
import { CareerView } from "./CareerView";

afterEach(cleanup);

const branchId = football.branches[0].id;
const snapshot = (week: string, value: number): RatingSnapshot => ({ week, ratings: { [branchId]: value }, overall: value, at: `${week}T00:00:00Z` });

const base = {
  tree: football,
  done: new Set<string>(),
  practiceDays: [],
  today: "2026-11-26",
  sessions: [],
  results: [],
  playerLevelId: null,
  xpEvents: [],
  ratingHistory: [],
  liftLog: [],
} as unknown as Parameters<typeof CareerView>[0];

describe("CareerView", () => {
  it("shows the totals and the ranks", () => {
    render(<CareerView {...base} />);
    expect(screen.getByRole("heading", { name: "Career totals" })).toBeTruthy();
    expect(screen.getAllByText("Before tracking").length).toBeGreaterThan(0);
  });

  it("draws a single rating snapshot as a round dot, not a stretched circle", () => {
    const { container } = render(<CareerView {...base} ratingHistory={[snapshot("2026-11-16", 40)]} />);
    const dot = container.querySelector(".career-lines svg line");
    expect(dot).not.toBeNull();
    expect(dot?.getAttribute("stroke-linecap")).toBe("round");
    expect(container.querySelector(".career-lines svg circle")).toBeNull();
  });

  it("draws a polyline for two or more snapshots", () => {
    const { container } = render(<CareerView {...base} ratingHistory={[snapshot("2026-11-16", 40), snapshot("2026-11-23", 45)]} />);
    expect(container.querySelector(".career-lines svg polyline")).not.toBeNull();
  });

  it("shows lifetime totals worked out from sessions, results and passes", () => {
    const routineSkill = football.skills.find((k) => k.routine)!;
    const [a, b] = football.skills;
    const xpEvents = [
      { key: missionKey("2026-11-20", a.id), xp: 30, active: true, at: "2026-11-20T10:00:00Z" },
      { key: missionKey("2026-11-21", a.id), xp: 30, active: false, at: "2026-11-21T10:00:00Z" },
    ];
    const { container } = render(
      <CareerView
        {...base}
        done={new Set([a.id, b.id])}
        practiceDays={["2026-11-17", "2026-11-18", "2026-11-19"]}
        sessions={[{ date: "2026-11-17", skillId: routineSkill.id }, { date: "2026-11-24", skillId: routineSkill.id }]}
        results={[{ skillId: a.id, date: "2026-11-20", value: 5 }]}
        xpEvents={xpEvents}
      />,
    );
    const stat = (label: string) => [...container.querySelectorAll(".career-stats div")].find((d) => d.querySelector("dt")!.textContent === label)!.querySelector("dd")!.textContent;
    expect(stat(t.career.sessions)).toBe("4");
    expect(stat(t.career.longestStreak)).toBe(t.practice.weeks(1));
    expect(stat(t.career.skillsDone)).toBe(t.progressScreen.branchCount(2, football.skills.length));
    expect(stat(t.career.missionsDone)).toBe("1");
    expect(stat(t.career.resultsSaved)).toBe("1");
    expect(stat(t.career.timeTrained)).not.toBe(t.career.hoursMinutes(0, 0));
  });

  it("lists XP per week with the total", () => {
    const a = football.skills[0];
    const xpEvents = [{ key: skillPassKey(a.id), xp: 40, active: true, at: "2026-11-25T10:00:00Z" }];
    const { container } = render(<CareerView {...base} xpEvents={xpEvents} />);
    expect(container.querySelectorAll(".career-weeks li")).toHaveLength(8);
    expect(screen.getByText(t.xp.total(40), { selector: "strong" })).toBeTruthy();
    expect([...container.querySelectorAll(".career-week-xp")].some((e) => e.textContent === t.xp.total(40))).toBe(true);
  });

  it("names each rank reached and dates it from the pass day of the skill that earned it", () => {
    const rank = football.levels.find((l) => l.at > 0)!;
    const ids = football.skills.slice(0, rank.at).map((k) => k.id);
    const xpEvents = ids.map((id, n) => ({ key: passDayKey(id, `2026-11-${String(10 + n).padStart(2, "0")}`), xp: 0, active: true, at: "2026-11-20T10:00:00Z" }));
    const { container } = render(<CareerView {...base} done={new Set(ids)} xpEvents={xpEvents} />);
    const rows = [...container.querySelectorAll(".career-ranks li")];
    expect(rows.map((r) => r.querySelector(".career-rank-name")!.textContent)).toEqual(football.levels.filter((l) => l.at <= rank.at).map((l) => l.name));
    const row = rows.find((r) => r.querySelector(".career-rank-name")!.textContent === rank.name)!;
    expect(row.querySelector(".career-rank-day")!.textContent).toBe(new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(new Date(2026, 10, 10 + rank.at - 1)));
  });

  it("shows the empty ratings note without history and a line per branch with it", () => {
    const empty = render(<CareerView {...base} />);
    expect(empty.getByText(t.career.ratingsEmpty)).toBeTruthy();
    cleanup();
    const { container } = render(<CareerView {...base} ratingHistory={[snapshot("2026-11-16", 40), snapshot("2026-11-23", 45)]} />);
    expect(screen.queryByText(t.career.ratingsEmpty)).toBeNull();
    expect(container.querySelectorAll(".career-lines li")).toHaveLength(1);
    expect(screen.getByText(t.career.lineValues(40, 45))).toBeTruthy();
  });
});
