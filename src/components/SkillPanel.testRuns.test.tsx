// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { SkillPanel } from "./SkillPanel";
import type { TestRuns } from "./TestMode";

afterEach(cleanup);

const skill = football.skills.find((s) => s.requires.length === 0 && (s.check?.kind === "count" || s.check?.kind === "hits") && s.check.seconds === undefined && !s.check.perSide)!;
const check = skill.check as { kind: "count" | "hits"; needed: number };
const tapName = check.kind === "hits" ? t.testMode.hit : t.testMode.addLabel;

function Panel({ kept, passed, step }: { kept: TestRuns; passed: boolean; step: number }) {
  const [done, setDone] = useState(() => new Set(passed ? [skill.id] : []));
  return (
    <SkillPanel
      tree={football}
      done={done}
      skillId={skill.id}
      onComplete={() => setDone(new Set([skill.id]))}
      onUndo={() => setDone(new Set())}
      onRetest={vi.fn()}
      levelStep={step}
      playerLevelName={null}
      target={null}
      onChangeLevel={vi.fn()}
      testRuns={kept}
    />
  );
}

const show = (kept: TestRuns, passed = false, step = 1) => render(<Panel kept={kept} passed={passed} step={step} />);
const openTest = () => fireEvent.click(screen.getByRole("button", { name: t.testMode.open }));
const tap = (times: number) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole("button", { name: tapName }));
};
const count = () => document.querySelector(".test-number")!.textContent;
/** The screen goes away under the test, as on the phone's Back. */
const leaveAfter = (kept: TestRuns, taps: number, passed = false) => {
  show(kept, passed);
  openTest();
  tap(taps);
  cleanup();
};

describe("a kept test run and a later retest", () => {
  it("carries on an unfinished run", () => {
    const kept: TestRuns = new Map();
    leaveAfter(kept, 2);
    show(kept);
    openTest();
    expect(count()).toBe("2");
  });

  it("does not keep a run that already passed", () => {
    const kept: TestRuns = new Map();
    leaveAfter(kept, check.needed);
    show(kept);
    openTest();
    expect(count()).toBe("0");
    expect(screen.queryByRole("button", { name: t.testMode.markPassed })).toBeNull();
  });

  it("drops the run when the skill is marked passed in the panel", () => {
    const kept: TestRuns = new Map();
    leaveAfter(kept, 2);
    show(kept);
    fireEvent.click(screen.getByRole("button", { name: t.panel.passed }));
    openTest();
    expect(count()).toBe("0");
  });

  it("drops the run on undo", () => {
    const kept: TestRuns = new Map();
    leaveAfter(kept, 2, true);
    show(kept, true);
    fireEvent.click(screen.getByRole("button", { name: t.panel.undo }));
    openTest();
    expect(count()).toBe("0");
  });

  it("starts again when the skill was passed or undone somewhere else, such as from the toast", () => {
    const kept: TestRuns = new Map();
    leaveAfter(kept, 2, true);
    show(kept, false);
    openTest();
    expect(count()).toBe("0");
  });

  it("starts again once the level step has changed", () => {
    const kept: TestRuns = new Map();
    leaveAfter(kept, 2);
    show(kept, false, 2);
    openTest();
    expect(count()).toBe("0");
  });
});
