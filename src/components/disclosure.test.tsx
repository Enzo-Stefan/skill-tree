// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { football } from "../data/football";
import { weights } from "../data/weights";
import type { XpState } from "../lib/useXp";
import { t } from "../i18n";
import { Dashboard } from "./Dashboard";
import { Disclosure } from "./Disclosure";
import { LevelUpBanner } from "./LevelUpBanner";
import { TrainedButton } from "./PracticeBar";
import { ProgressScreen } from "./ProgressScreen";

const xp = { total: 10, level: { level: 1, into: 0, span: 100, progress: 0 }, earned: [], events: [] } as unknown as XpState;
const noop = () => {};

afterEach(cleanup);

describe("Disclosure", () => {
  it("points each summary at its own body, and leaves the expanded state to details", () => {
    const { container } = render(
      <>
        <Disclosure title="One">first</Disclosure>
        <Disclosure title="Two">second</Disclosure>
      </>,
    );
    const ids = [...container.querySelectorAll("details")].map((d) => {
      const summary = d.querySelector("summary")!;
      const body = d.querySelector(".more-body")!;
      expect(summary.getAttribute("aria-controls")).toBe(body.id);
      expect(summary.hasAttribute("aria-expanded")).toBe(false);
      fireEvent.click(summary);
      expect(d.open).toBe(true);
      return body.id;
    });
    expect(new Set(ids).size).toBe(2);
  });
});

describe("Train actions", () => {
  it("reports the trained state as pressed and toggles on click", () => {
    const onToggle = vi.fn();
    const { getByRole, rerender } = render(<TrainedButton trainedToday={false} onToggle={onToggle} />);
    const button = getByRole("button", { name: t.practice.train });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<TrainedButton trainedToday onToggle={onToggle} />);
    expect(getByRole("button", { name: t.practice.trained }).getAttribute("aria-pressed")).toBe("true");
  });

  it("leaves the primary style to Continue training when a level-up is due", () => {
    const { container } = render(<LevelUpBanner onYes={noop} onLater={noop} />);
    expect(container.querySelectorAll(".btn")).toHaveLength(2);
    expect(container.querySelector(".btn.primary")).toBeNull();
  });
});

/** The titles of the collapsed sections, in order, after checking each starts closed. */
function sections(container: HTMLElement): string[] {
  return [...container.querySelectorAll("details.more")].map((d) => {
    expect(d.hasAttribute("open")).toBe(false);
    return d.querySelector("summary .more-title")!.textContent!;
  });
}

const outside = (el: Element | null) => el !== null && el.closest("details") === null;

describe("Train dashboard", () => {
  it("leads with today and collapses the rest into one section", () => {
    const { container, getByText } = render(
      <Dashboard
        tree={football}
        xp={xp}
        done={new Set()}
        plan={{ days: [], unplaced: [] }}
        ticks={new Set()}
        sessions={[]}
        today="2026-12-02"
        challengeContext={{ practiceDays: [], sessions: [], passDays: [] }}
        rank="Rookie"
        suggested={football.skills[0]!}
        onOpenSkill={noop}
        onOpenToday={noop}
        practice={<div id="practice" />}
        trainButton={<button id="trained" type="button" />}
        nudge={2}
      />,
    );
    expect(outside(container.querySelector(".dash-continue"))).toBe(true);
    expect(outside(getByText(t.dashboard.missions))).toBe(true);
    expect(outside(getByText(t.practice.nudge(2)))).toBe(true);
    expect(outside(container.querySelector("#trained")!)).toBe(true);
    expect(container.querySelectorAll(".btn.primary")).toHaveLength(1);
    expect(sections(container)).toEqual([t.dashboard.progress]);
    for (const text of [t.xp.form, t.dashboard.football, t.dashboard.challenges, t.dashboard.recent]) expect(getByText(text).closest("details"), text).not.toBeNull();
    for (const selector of ["#practice", ".dash-rank"]) expect(container.querySelector(selector)!.closest("details"), selector).not.toBeNull();
  });

  it("renders without the practice bar and trained button", () => {
    const { container, queryByRole } = render(
      <Dashboard
        tree={football}
        xp={xp}
        done={new Set()}
        plan={{ days: [], unplaced: [] }}
        ticks={new Set()}
        sessions={[]}
        today="2026-12-02"
        challengeContext={{ practiceDays: [], sessions: [], passDays: [] }}
        rank="Rookie"
        suggested={null}
        onOpenSkill={noop}
        onOpenToday={noop}
      />,
    );
    expect(sections(container)).toEqual([t.dashboard.progress]);
    expect(queryByRole("region", { name: t.practice.label })).toBeNull();
    expect(queryByRole("button", { name: t.practice.train })).toBeNull();
  });

  it("keeps Next up behind the tap on a day with a session, so Continue is the one action", () => {
    const skill = football.skills.find((s) => s.routine)!;
    const { container } = render(
      <Dashboard
        tree={football}
        xp={xp}
        done={new Set()}
        plan={{ days: [{ date: "2026-12-02", rest: false, items: [{ skillId: skill.id, minutes: 15, heavy: false }], minutes: 15 }], unplaced: [] }}
        ticks={new Set()}
        sessions={[]}
        today="2026-12-02"
        challengeContext={{ practiceDays: [], sessions: [], passDays: [] }}
        rank="Rookie"
        suggested={football.skills[0]!}
        onOpenSkill={noop}
        onOpenToday={noop}
      />,
    );
    expect(outside(container.querySelector(".dash-continue"))).toBe(true);
    expect(container.querySelector(".next-up")!.closest("details")).not.toBeNull();
  });
});

describe("Progress screen", () => {
  const props = {
    done: new Set<string>(),
    playerLevelName: "Beginner 1",
    playerStep: 1,
    levelTestAhead: true,
    practiceDays: [],
    today: "2026-12-02",
    daysThisWeek: 0,
    weekCanCount: true,
    streakWeeks: 0,
    liftLog: [],
    onShare: noop,
    onOpenLeaderboard: noop,
    hasProgress: true,
    ratings: { branches: {}, overall: 10 },
    xp,
  };
  const common = [t.progressScreen.rankLabel, t.playerCard.title, t.leaderboard.title, t.progressScreen.branches];

  it("shows form, level and week, and collapses the rest", () => {
    const { container } = render(<ProgressScreen {...props} tree={football} />);
    for (const id of ["progress-form", "progress-level", "progress-week"]) expect(outside(container.querySelector(`#${id}`)), id).toBe(true);
    for (const id of ["progress-rank", "player-card-title", "progress-board", "progress-branches"]) expect(container.querySelector(`#${id}`)!.closest("details"), id).not.toBeNull();
    expect(sections(container)).toEqual(common);
  });

  it("adds personal bests only for a tree with lifts", () => {
    const { container } = render(<ProgressScreen {...props} tree={weights} />);
    expect(sections(container)).toEqual([...common, t.lifts.bestsTitle]);
  });

  it("keeps the collapsed sections inside the Overview view", () => {
    const { container, getByRole } = render(<ProgressScreen {...props} tree={football} />);
    expect(outside(getByRole("button", { name: t.career.career }))).toBe(true);
    expect(container.querySelectorAll("#progress-rank")).toHaveLength(1);

    fireEvent.click(getByRole("button", { name: t.career.career }));
    expect(container.querySelectorAll("details.more")).toHaveLength(0);
    expect(container.querySelector("#career-totals")).not.toBeNull();

    fireEvent.click(getByRole("button", { name: t.career.overview }));
    expect(container.querySelector("#career-totals")).toBeNull();
    expect(sections(container)).toEqual(common);
  });
});
