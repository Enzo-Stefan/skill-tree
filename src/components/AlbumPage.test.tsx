// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { football } from "../data/football";
import { AlbumPage } from "./AlbumPage";

afterEach(cleanup);

describe("AlbumPage", () => {
  it("shows a page per branch with passed counts and opens a tapped card", () => {
    const first = football.skills.find((s) => s.branch) ?? football.skills[0];
    const onOpen = vi.fn();
    render(<AlbumPage tree={football} done={new Set([first.id])} onOpenSkill={onOpen} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(football.branches.length);
    fireEvent.click(screen.getByRole("button", { name: first.name }));
    expect(onOpen).toHaveBeenCalledWith(first.id);
  });

  it("fills the foil edge by tier", () => {
    const skill = football.skills.find((s) => s.branch) ?? football.skills[0];
    const { container } = render(<AlbumPage tree={football} done={new Set([skill.id])} tiers={new Map([[skill.id, "silver"]])} onOpenSkill={() => {}} />);
    const node = container.querySelector<HTMLElement>('.skill-node[data-tier="silver"]');
    expect(Number(node?.style.getPropertyValue("--foil"))).toBeCloseTo(2 / 3);
  });
});
