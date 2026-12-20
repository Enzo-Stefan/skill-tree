// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { NextUpCard } from "./NextUpCard";

afterEach(cleanup);

const start = football.skills.find((s) => s.requires.length === 0)!;
const final = football.skills.find((s) => s.branch === null && s.requires.length > 0)!;
const inBranch = football.skills.find((s) => s.branch !== null && s.requires.length > 0)!;

describe("NextUpCard", () => {
  it("names the skill and opens it when tapped", () => {
    const onOpen = vi.fn();
    render(<NextUpCard tree={football} skill={start} done={new Set()} onOpen={onOpen} />);
    expect(screen.getByText(start.name)).toBeTruthy();
    fireEvent.click(screen.getByRole("button"));
    expect(onOpen).toHaveBeenCalledWith(start);
  });

  it("explains the starting skill", () => {
    render(<NextUpCard tree={football} skill={start} done={new Set()} onOpen={() => {}} />);
    expect(screen.getByText(t.nextUp.start)).toBeTruthy();
  });

  it("explains the final skill", () => {
    render(<NextUpCard tree={football} skill={final} done={new Set()} onOpen={() => {}} />);
    expect(screen.getByText(t.nextUp.final)).toBeTruthy();
  });

  it("names the branch for a skill inside one", () => {
    const branch = football.branches.find((b) => b.id === inBranch.branch)!;
    render(<NextUpCard tree={football} skill={inBranch} done={new Set()} onOpen={() => {}} />);
    const reason = document.querySelector(".next-up-reason")!.textContent;
    expect([t.nextUp.leastDone(branch.name), t.nextUp.goodNextStep(branch.name)]).toContain(reason);
  });
});
