// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { skillState } from "../lib/progress";
import type { Skill } from "../types";
import { inUnlockOrder } from "./nextUp";
import { skillStatus } from "./mastery";
import { SectionView } from "./SectionView";

afterEach(cleanup);

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const branch = football.branches[0];
const branchSkills = inUnlockOrder(football.skills.filter((s) => s.branch === branch.id));
const done = new Set(["root"]);
const locked = branchSkills.filter((s) => skillState(s, done) === "locked");
const firstAvailable = branchSkills.find((s) => skillState(s, done) === "available")!;

function renderSection(doneSet: Set<string>, onSelect = vi.fn()) {
  render(<SectionView tree={football} done={doneSet} branchId={branch.id} selectedId="" onSelect={onSelect} />);
  return onSelect;
}

const seeAll = () => screen.getByRole("button", { name: t.tree.seeAll });
const startButtons = () => screen.queryAllByRole("button", { name: t.tree.startSkill });
const lockedStatus = (s: Skill) => skillStatus(football, done, s, "locked");

describe("SectionView", () => {
  it("shows only the next skill with one Start button, and hides locked skills", () => {
    expect(locked.length).toBeGreaterThan(0);
    renderSection(done);
    expect(startButtons()).toHaveLength(1);
    expect(screen.getByText(firstAvailable.name)).toBeTruthy();
    for (const s of locked) expect(screen.queryByText(s.name)).toBeNull();
    expect(screen.queryByText(lockedStatus(locked[0]))).toBeNull();
    expect(seeAll().getAttribute("aria-expanded")).toBe("false");
  });

  it("See all reveals the locked skills with their After lines, and hides them again", () => {
    renderSection(done);
    fireEvent.click(seeAll());
    expect(seeAll().getAttribute("aria-expanded")).toBe("true");
    for (const s of locked) expect(screen.getByText(s.name)).toBeTruthy();
    expect(screen.getAllByText(lockedStatus(locked[0])).length).toBeGreaterThan(0);
    fireEvent.click(seeAll());
    expect(seeAll().getAttribute("aria-expanded")).toBe("false");
    for (const s of locked) expect(screen.queryByText(s.name)).toBeNull();
  });

  it("lists passed skills in the section without a Start button", () => {
    const passedDone = new Set(["root", firstAvailable.id]);
    renderSection(passedDone);
    expect(screen.getByText(firstAvailable.name)).toBeTruthy();
    expect(startButtons()).toHaveLength(1);
    expect(startButtons()[0].closest(".section-next")).not.toBeNull();
  });

  it("Start calls onSelect with the next skill's id", () => {
    const onSelect = renderSection(done);
    fireEvent.click(startButtons()[0]);
    expect(onSelect).toHaveBeenCalledWith(firstAvailable.id);
  });
});
