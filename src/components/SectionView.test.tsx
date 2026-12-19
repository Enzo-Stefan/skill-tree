// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { t } from "../i18n";
import { skillState } from "../lib/progress";
import type { Skill } from "../types";
import { inUnlockOrder } from "./nextUp";
import { skillStatus } from "./mastery";
import { Dashboard } from "./Dashboard";
import { SectionView } from "./SectionView";
import { SkillPanel } from "./SkillPanel";
import type { XpState } from "../lib/useXp";

afterEach(cleanup);

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const branch = football.branches[0];
const branchSkills = inUnlockOrder(football.skills.filter((s) => s.branch === branch.id));
const fresh = new Set<string>();
const done = new Set(["root"]);
const locked = branchSkills.filter((s) => skillState(s, done) === "locked");
const firstAvailable = branchSkills.find((s) => skillState(s, done) === "available")!;

function renderSection(doneSet: Set<string>, showStart: boolean, onSelect = vi.fn()) {
  render(<SectionView tree={football} done={doneSet} branchId={branch.id} selectedId="" showStart={showStart} onSelect={onSelect} />);
  return onSelect;
}

const toggle = () => document.querySelector<HTMLButtonElement>(".section-see-all")!;
const startButtons = () => screen.queryAllByRole("button", { name: t.tree.startSkill });
const lockedStatus = (s: Skill) => skillStatus(football, done, s, "locked");

describe("SectionView", () => {
  it("shows one Start inside the NEXT UP card for a new player, and hides locked skills", () => {
    expect(locked.length).toBeGreaterThan(0);
    renderSection(fresh, true);
    expect(startButtons()).toHaveLength(1);
    expect(startButtons()[0].closest(".section-next")!.querySelector(".skill.next")).not.toBeNull();
    for (const s of locked) expect(screen.queryByText(s.name)).toBeNull();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });

  it("does not offer the capstone as NEXT UP in a finished branch", () => {
    const wb = weights.branches[0];
    const capstone = weights.skills.find((s) => s.branch === null && s.requires.length > 0)!;
    const all = new Set(weights.skills.filter((s) => s.id !== capstone.id).map((s) => s.id));
    expect(skillState(capstone, all)).toBe("available");
    render(<SectionView tree={weights} done={all} branchId={wb.id} selectedId="" onSelect={vi.fn()} />);
    expect(document.querySelector(".section-next")).toBeNull();
    expect(screen.queryByText(capstone.name)).toBeNull();
  });

  it("drops the Start button once a skill is passed, because Continue training carries the action", () => {
    renderSection(done, false);
    expect(screen.getByText(firstAvailable.name)).toBeTruthy();
    expect(startButtons()).toHaveLength(0);
    expect(document.querySelectorAll(".section-next .btn.primary")).toHaveLength(0);
  });

  it("the toggle reads See all, then Hide locked, and reveals the locked skills", () => {
    renderSection(done, false);
    expect(toggle().textContent).toBe(t.tree.seeAll);
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(toggle().textContent).toBe(t.tree.hideLocked);
    for (const s of locked) expect(screen.getByText(s.name)).toBeTruthy();
    expect(screen.getAllByText(lockedStatus(locked[0])).length).toBeGreaterThan(0);
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(toggle().textContent).toBe(t.tree.seeAll);
    for (const s of locked) expect(screen.queryByText(s.name)).toBeNull();
  });

  it("Start calls onSelect with the NEXT UP skill's id", () => {
    const onSelect = renderSection(fresh, true);
    fireEvent.click(startButtons()[0]);
    expect(onSelect).toHaveBeenCalledWith(document.querySelector<HTMLElement>(".section-next [data-skill-id]")!.dataset.skillId);
  });
});

const xp = { total: 0, level: { level: 1, into: 0, span: 100, progress: 0 }, earned: [], events: [] } as unknown as XpState;

describe("Train screen primary action", () => {
  it.each([
    ["a new player", fresh, 1],
    ["a player with a passed skill", done, 1],
  ])("has exactly one filled button for %s", (_, passed, expected) => {
    const next = football.skills.find((s) => s.branch === null)!;
    const { container } = render(
      <>
        <Dashboard
          tree={football}
          xp={xp}
          done={passed}
          plan={{ days: [], unplaced: [] }}
          ticks={new Set()}
          sessions={[]}
          today="2026-12-02"
          rank="Rookie"
          suggested={next}
          onOpenSkill={vi.fn()}
          onOpenToday={vi.fn()}
        />
        <SectionView tree={football} done={passed} branchId={branch.id} selectedId="" showStart={passed.size === 0} onSelect={vi.fn()} />
      </>,
    );
    expect(container.querySelectorAll(".btn.primary")).toHaveLength(expected);
  });

  it("keeps one filled button on desktop for a new player, with the side panel open", () => {
    const first = inUnlockOrder(football.skills.filter((s) => s.branch === null)).find((s) => skillState(s, fresh) === "available")!;
    const { container } = render(
      <>
        <SectionView tree={football} done={fresh} branchId={branch.id} selectedId={first.id} showStart onSelect={vi.fn()} />
        <SkillPanel
          tree={football}
          done={fresh}
          skillId={first.id}
          onComplete={vi.fn()}
          onUndo={vi.fn()}
          playerLevelName={null}
          target={null}
          onChangeLevel={vi.fn()}
          passSecondary
        />
      </>,
    );
    const primary = container.querySelectorAll(".btn.primary");
    expect(primary).toHaveLength(1);
    expect(primary[0].textContent).toBe(t.tree.startSkill);
    expect(screen.getByRole("button", { name: t.panel.passed }).className).toBe("btn");
  });

  it("scrolls the revealed skill row into view", async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(<SectionView tree={football} done={done} branchId={branch.id} selectedId="" onSelect={vi.fn()} scrollTo={{ id: firstAvailable.id }} />);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.contexts[0]).toBe(document.querySelector(`[data-skill-id="${firstAvailable.id}"]`));
    scrollIntoView.mockRestore();
    vi.unstubAllGlobals();
  });
});
