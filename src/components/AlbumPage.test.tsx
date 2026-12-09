// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { football } from "../data/football";
import { AlbumPage } from "./AlbumPage";
import { t } from "../i18n";

afterEach(cleanup);

describe("AlbumPage", () => {
  it("shows a page per branch with passed counts and opens a tapped card", () => {
    const first = football.skills.find((s) => s.branch) ?? football.skills[0];
    const onOpen = vi.fn();
    render(<AlbumPage tree={football} done={new Set([first.id])} onOpenSkill={onOpen} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(football.branches.length + 1);
    fireEvent.click(screen.getByRole("button", { name: `${first.name}, ${t.tree.passed}` }));
    expect(onOpen).toHaveBeenCalledWith(first.id);
  });

  it("reads out each card's status and includes the start and final skills", () => {
    const done = new Set([football.skills[0].id]);
    render(<AlbumPage tree={football} done={done} tiers={new Map([[football.skills[0].id, "gold"]])} onOpenSkill={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(football.skills.length);
    expect(screen.getByRole("button", { name: `${football.skills[0].name}, ${t.tree.passedWith(t.tree.mastery.gold)}` })).toBeTruthy();
    const locked = football.skills.find((s) => !done.has(s.id) && s.requires.some((id) => !done.has(id)));
    expect(screen.getByRole("button", { name: new RegExp(`^${locked?.name}, After`) })).toBeTruthy();
  });

  it("fills the foil edge by tier", () => {
    const skill = football.skills.find((s) => s.branch) ?? football.skills[0];
    const { container } = render(<AlbumPage tree={football} done={new Set([skill.id])} tiers={new Map([[skill.id, "silver"]])} onOpenSkill={() => {}} />);
    const node = container.querySelector<HTMLElement>('.skill-node[data-tier="silver"]');
    expect(Number(node?.style.getPropertyValue("--foil"))).toBeCloseTo(2 / 3);
  });

  it("names each share button after its branch", () => {
    const done = new Set(football.skills.filter((s) => s.branch).map((s) => s.id));
    const onShare = vi.fn();
    render(<AlbumPage tree={football} done={done} onOpenSkill={() => {}} onSharePage={onShare} />);
    const branch = football.branches[0];
    fireEvent.click(screen.getByRole("button", { name: `Share page: ${branch.name}` }));
    expect(onShare).toHaveBeenCalledWith(branch.id);
    expect(screen.getAllByRole("button", { name: /^Share page: / })).toHaveLength(football.branches.length);
  });
});
