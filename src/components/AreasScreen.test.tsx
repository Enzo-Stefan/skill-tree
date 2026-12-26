// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { AreasScreen } from "./AreasScreen";

afterEach(cleanup);

function show(over: Partial<Parameters<typeof AreasScreen>[0]> = {}) {
  const handlers = { onPageChange: vi.fn(), onSwitchTree: vi.fn(async () => {}), onOpenSkill: vi.fn(), onSharePage: vi.fn() };
  render(<AreasScreen tree={football} done={new Set()} trees={[]} branchId={null} page={null} {...handlers} {...over} />);
  return handlers;
}

const pageName = () => document.querySelector(".album-head span")!.textContent;

describe("AreasScreen", () => {
  it("shows one album page, defaulting to the first branch", () => {
    show();
    expect(screen.getByRole("heading", { level: 1, name: t.areas.title })).toBeTruthy();
    expect(document.querySelectorAll(".album-page")).toHaveLength(1);
    expect(pageName()).toBe(football.branches[0].name);
  });

  it("prefers the saved page, then the open branch, and ignores ones that do not exist", () => {
    show({ page: football.branches[1].id, branchId: football.branches[2].id });
    expect(pageName()).toBe(football.branches[1].name);
    cleanup();
    show({ page: "nope", branchId: football.branches[2].id });
    expect(pageName()).toBe(football.branches[2].name);
    cleanup();
    show({ page: "nope", branchId: "nope" });
    expect(pageName()).toBe(football.branches[0].name);
  });

  it("reports the chip tapped, for parts and for the end chip alike", () => {
    const { onPageChange } = show();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${football.branches[1].name}`) }));
    expect(onPageChange).toHaveBeenCalledWith(football.branches[1].id);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${t.areas.albumEnds}`) }));
    expect(onPageChange).toHaveBeenCalledTimes(2);
  });

  it("offers Continue only when there is a skill and a handler", () => {
    const skill = football.skills[0];
    const onContinue = vi.fn();
    show({ continueSkill: skill, onContinue });
    fireEvent.click(screen.getByRole("button", { name: t.areas.continueTo(skill.name) }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    cleanup();
    show({ continueSkill: skill });
    expect(screen.queryByRole("button", { name: t.areas.continueTo(skill.name) })).toBeNull();
  });
});
