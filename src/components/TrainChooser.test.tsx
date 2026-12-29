// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import type { TreeSummary } from "../lib/activeTree";
import { TrainChooser } from "./TrainChooser";

afterEach(cleanup);

const trees: TreeSummary[] = [
  { id: "football", title: "Football", shortName: "Football", tagline: "", done: 0, total: 32, rank: "", active: true },
  { id: "weights", title: "Weights", shortName: "Weights", tagline: "", done: 0, total: 20, rank: "", active: false },
  { id: "later", title: "Later", shortName: "Later", tagline: "", done: 0, total: 0, rank: "", active: false, soon: true },
];

function show(over: Partial<Parameters<typeof TrainChooser>[0]> = {}) {
  const handlers = { onPickArea: vi.fn(), onPickPart: vi.fn(), onBack: vi.fn(), onOpenSkill: vi.fn() };
  render(
    <TrainChooser tree={football} trees={trees} done={new Set()} tiers={new Map()} nav={null} suggested={null} celebration={null} switching={null} {...handlers} {...over} />,
  );
  return handlers;
}

const branch = football.branches[0];
const start = football.skills.find((s) => s.requires.length === 0)!;

describe("TrainChooser", () => {
  it("lists the areas that are available, leaving out coming-soon ones, and picks one", () => {
    const { onPickArea } = show();
    expect(screen.getByRole("heading", { name: t.chooser.areaTitle })).toBeTruthy();
    expect(screen.queryByText("Later")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Weights/ }));
    expect(onPickArea).toHaveBeenCalledWith("weights");
  });

  it("offers Continue only once something is done and a skill is suggested", () => {
    const { onOpenSkill } = show({ done: new Set([start.id]), suggested: football.skills[1] });
    fireEvent.click(screen.getByRole("button", { name: t.hero.start }));
    expect(onOpenSkill).toHaveBeenCalledWith(football.skills[1].id);
    cleanup();
    show({ suggested: football.skills[1] });
    expect(screen.queryByRole("button", { name: t.hero.start })).toBeNull();
  });

  it("ignores taps on an area while another is opening", () => {
    const { onPickArea } = show({ switching: "weights" });
    fireEvent.click(screen.getByRole("button", { name: /Football/ }));
    expect(onPickArea).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Weights/ }).getAttribute("aria-busy")).toBe("true");
  });

  it("shows the parts of an area with progress, and picks or goes back", () => {
    const { onPickPart, onBack } = show({ nav: { tree: "football", branch: null } });
    expect(screen.getByRole("heading", { name: t.chooser.partTitle })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${branch.name}`) }));
    expect(onPickPart).toHaveBeenCalledWith(branch.id);
    fireEvent.click(screen.getByRole("button", { name: t.chooser.backToAreas }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows only the open skills of a part, then all of them after See all, and fewer again", () => {
    show({ nav: { tree: "football", branch: branch.id } });
    const own = football.skills.filter((s) => s.branch === branch.id).length + 1;
    const before = document.querySelectorAll(".skill-list li").length;
    expect(before).toBeLessThan(own);
    fireEvent.click(screen.getByRole("button", { name: t.chooser.seeAll }));
    expect(document.querySelectorAll(".skill-list li")).toHaveLength(own);
    fireEvent.click(screen.getByRole("button", { name: t.chooser.showFewer }));
    expect(document.querySelectorAll(".skill-list li")).toHaveLength(before);
  });

  it("opens a skill from a part and goes back to the parts", () => {
    const { onOpenSkill, onBack } = show({ nav: { tree: "football", branch: branch.id } });
    fireEvent.click(document.querySelector<HTMLElement>(".skill-list button[data-skill-id]")!);
    expect(onOpenSkill).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: t.chooser.backToParts }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe("the Train hero", () => {
  const started = { done: new Set([start.id]), suggested: football.skills[1] };
  const numbers = () => [...document.querySelectorAll(".hero-stats div")].map((d) => [d.querySelector("dt")!.textContent, d.querySelector("dd")!.textContent]);

  it("shows skills, XP, days and the streak once there is one", () => {
    show({ ...started, stats: { xp: 300, daysThisWeek: 2, streakWeeks: 3 } });
    expect(numbers()).toEqual([
      [t.hero.skills, `1/${football.skills.length}`],
      [t.hero.xp, "300"],
      [t.hero.week, "2"],
      [t.hero.streak, "3"],
    ]);
    cleanup();
    show({ ...started, stats: { xp: 0, daysThisWeek: 0, streakWeeks: 0 } });
    expect(numbers().map(([label]) => label)).not.toContain(t.hero.streak);
  });

  it("opens this area's parts from Browse skills", () => {
    const { onPickArea } = show(started);
    fireEvent.click(screen.getByRole("button", { name: t.hero.browse }));
    expect(onPickArea).toHaveBeenCalledWith(football.id);
  });
});
