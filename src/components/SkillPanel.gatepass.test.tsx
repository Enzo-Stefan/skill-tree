// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { SkillPanel } from "./SkillPanel";

// Stand-in for test mode: one button that reports a pass, and whether the panel let the skill be passed.
vi.mock("./TestMode", () => ({
  TestMode: ({ canPass, onPassed }: { canPass: boolean; onPassed: () => void }) => (
    <button type="button" disabled={!canPass} onClick={onPassed}>
      mock-pass
    </button>
  ),
}));

afterEach(cleanup);

function panel(skillId: string, done: Set<string>) {
  const onComplete = vi.fn();
  const onRetest = vi.fn();
  render(
    <SkillPanel
      tree={football}
      done={done}
      skillId={skillId}
      onComplete={onComplete}
      onRetest={onRetest}
      onUndo={vi.fn()}
      playerLevelName="Beginner 1"
      target={null}
      onChangeLevel={vi.fn()}
    />,
  );
  return { onComplete, onRetest };
}

const startTest = () => fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);

describe("passing an advanced skill through test mode", () => {
  it("marks it passed, and is the only way to", () => {
    const skill = football.skills.find((s) => s.id === "bc4")!;
    const { onComplete, onRetest } = panel("bc4", new Set(skill.requires));
    expect(screen.queryByRole("button", { name: t.panel.passed })).toBeNull();
    startTest();
    fireEvent.click(screen.getByText("mock-pass"));
    expect(onComplete).toHaveBeenCalledExactlyOnceWith("bc4");
    expect(onRetest).not.toHaveBeenCalled();
  });

  it("counts a pass on a skill already passed as a retest, not a new pass", () => {
    const skill = football.skills.find((s) => s.id === "bc4")!;
    const { onComplete, onRetest } = panel("bc4", new Set([...skill.requires, "bc4"]));
    startTest();
    fireEvent.click(screen.getByText("mock-pass"));
    expect(onRetest).toHaveBeenCalledExactlyOnceWith("bc4");
    expect(onComplete).not.toHaveBeenCalled();
  });
});
