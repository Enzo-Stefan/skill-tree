// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { SkillItem } from "./SkillTree";

afterEach(cleanup);

const start = football.skills.find((s) => s.requires.length === 0)!;
const final = football.skills.find((s) => s.big)!;
const middle = football.skills.find((s) => s.requires.length > 0 && !s.big)!;

function show(skill = middle, over: Partial<Parameters<typeof SkillItem>[0]> = {}) {
  const onSelect = vi.fn();
  render(<SkillItem skill={skill} state="available" layout="row" color="#c0c0c0" selected={false} next={false} number={4} sub="Ready to train" onSelect={onSelect} {...over} />);
  return { onSelect };
}

describe("SkillItem", () => {
  it("is a button named by the skill, its status and whether it is next", () => {
    show(middle, { next: true });
    expect(screen.getByRole("button", { name: t.tree.nodeLabel(middle.name, "Ready to train", true) })).toBeTruthy();
  });

  it("selects the skill on tap and marks the selected one as current", () => {
    const { onSelect } = show();
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith(middle.id);
    expect(button.getAttribute("aria-current")).toBeNull();
    cleanup();
    show(middle, { selected: true });
    expect(screen.getByRole("button").getAttribute("aria-current")).toBe("true");
  });

  it("shows the sub line only in the row layout, and the next-up badge only for the next skill", () => {
    show(middle, { next: true });
    expect(document.querySelector(".skill-sub")).not.toBeNull();
    expect(screen.getByText(t.tree.nextUp)).toBeTruthy();
    cleanup();
    show(middle, { layout: "card" });
    expect(document.querySelector(".skill-sub")).toBeNull();
    expect(screen.queryByText(t.tree.nextUp)).toBeNull();
  });

  it("labels the start tile GO, the final tile 90' and any other open skill with a play mark", () => {
    show(start);
    expect(document.querySelector(".card-art")!.textContent).toBe(t.tree.startTile);
    cleanup();
    show(final);
    expect(document.querySelector(".card-art")!.textContent).toBe(t.tree.finalTile);
    cleanup();
    show(middle);
    expect(document.querySelector(".card-art svg")).not.toBeNull();
  });

  it("carries the state, effect and branch colour as classes and variables", () => {
    show(middle, { state: "done", effect: "unlock" });
    const button = screen.getByRole("button");
    expect(button.classList.contains("done")).toBe(true);
    expect(button.classList.contains("row")).toBe(true);
    expect(button.classList.contains("fx-unlock")).toBe(true);
    expect(button.style.getPropertyValue("--c")).toBe("#c0c0c0");
    expect(button.dataset.skillId).toBe(middle.id);
  });
});
