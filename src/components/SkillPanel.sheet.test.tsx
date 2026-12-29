// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { SkillPanel } from "./SkillPanel";

afterEach(cleanup);

function panel(skillId: string, over: { sheet?: boolean } = {}) {
  const skill = football.skills.find((s) => s.id === skillId)!;
  return render(
    <SkillPanel
      tree={football}
      done={new Set(skill.requires)}
      skillId={skillId}
      onComplete={vi.fn()}
      onUndo={vi.fn()}
      onClose={over.sheet ? vi.fn() : undefined}
      playerLevelName="Beginner 1"
      target={null}
      onChangeLevel={vi.fn()}
    />,
  );
}

describe("the full skill page", () => {
  it("keeps Start test and I passed together, above the drill", () => {
    panel("bc1");
    const start = screen.getByRole("button", { name: t.testMode.open });
    const passed = screen.getByRole("button", { name: t.panel.passed });
    const drill = document.querySelector(".drill")!;
    for (const el of [start, passed]) expect(el.compareDocumentPosition(drill) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("Tab on the phone sheet", () => {
  it("wraps inside the sheet instead of reaching the screen behind", () => {
    const behind = document.body.appendChild(document.createElement("button"));
    panel("bc1", { sheet: true });
    behind.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.querySelector(".panel")!.contains(document.activeElement)).toBe(true);
    behind.remove();
  });

  it("still reaches a toast on top of the sheet", () => {
    const toast = document.body.appendChild(document.createElement("div"));
    toast.className = "toast";
    const undo = toast.appendChild(document.createElement("button"));
    panel("bc1", { sheet: true });
    const items = document.querySelectorAll<HTMLElement>(".panel button, .panel a[href]");
    items[items.length - 1]!.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(undo);
    toast.remove();
  });

  // jsdom moves no focus on Tab, so "not prevented and not moved" means the browser's own Tab runs.
  const leftToTheBrowser = () => {
    expect(document.activeElement).toBe(document.body);
    expect(fireEvent.keyDown(window, { key: "Tab" })).toBe(true);
    expect(document.activeElement).toBe(document.body);
  };

  it("does not jump to the top after Swipe up removes itself", () => {
    panel("bc1", { sheet: true });
    const more = document.querySelector<HTMLButtonElement>(".sheet-more")!;
    more.focus();
    fireEvent.click(more);
    leftToTheBrowser();
  });

  it("does not jump to the top after the play button is replaced by the video", () => {
    panel(football.skills.find((s) => s.video)!.id, { sheet: true });
    const play = document.querySelector<HTMLButtonElement>(".video-poster")!;
    play.focus();
    fireEvent.click(play);
    expect(document.querySelector(".panel iframe")).not.toBeNull();
    leftToTheBrowser();
  });

  it("lets Tab go while the sheet is sliding away", () => {
    const main = document.body.appendChild(document.createElement("main"));
    main.setAttribute("data-sheet-closing", "true");
    const behind = document.body.appendChild(document.createElement("button"));
    panel("bc1", { sheet: true });
    behind.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(behind);
    main.remove();
    behind.remove();
  });
});
