// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { BranchTabs } from "./BranchTabs";

afterEach(cleanup);

const first = football.branches[0];

describe("BranchTabs", () => {
  it("shows one tab per branch with its passed count, and marks the active one", () => {
    const passed = football.skills.find((s) => s.branch === first.id)!;
    render(<BranchTabs tree={football} done={new Set([passed.id])} activeId={first.id} onChange={() => {}} />);
    const group = screen.getByRole("group", { name: t.branchTabs.label });
    expect(group.querySelectorAll(".branch-tab")).toHaveLength(football.branches.length);
    const total = football.skills.filter((s) => s.branch === first.id).length;
    const active = screen.getByRole("button", { name: new RegExp(`^${first.name}`) });
    expect(active.getAttribute("aria-current")).toBe("true");
    expect(active.textContent).toContain(`1/${total}`);
    expect(screen.getByRole("button", { name: new RegExp(`^${football.branches[1].name}`) }).getAttribute("aria-current")).toBeNull();
  });

  it("reports the branch tapped", () => {
    const onChange = vi.fn();
    render(<BranchTabs tree={football} done={new Set()} activeId={null} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${football.branches[1].name}`) }));
    expect(onChange).toHaveBeenCalledWith(football.branches[1].id);
  });

  it("adds the end chip only when asked and when some skill belongs to no branch", () => {
    const onChange = vi.fn();
    const { rerender } = render(<BranchTabs tree={football} done={new Set()} activeId={null} onChange={onChange} />);
    expect(screen.queryByRole("button", { name: t.areas.albumEnds })).toBeNull();
    rerender(<BranchTabs tree={football} done={new Set()} activeId="ends" onChange={onChange} ends="ends" />);
    const end = screen.getByRole("button", { name: t.areas.albumEnds });
    expect(end.getAttribute("aria-current")).toBe("true");
    fireEvent.click(end);
    expect(onChange).toHaveBeenCalledWith("ends");
  });
});
