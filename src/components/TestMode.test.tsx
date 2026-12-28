// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { t } from "../i18n";
import type { Skill, TestCheck } from "../types";
import { TestMode, type TestRuns } from "./TestMode";
import { isRunnable, type RunnableCheck } from "./testRun";

afterEach(cleanup);

function pick(match: (c: TestCheck) => boolean): { skill: Skill; check: RunnableCheck } {
  const skill = [...football.skills, ...weights.skills].find((s) => s.check && match(s.check))!;
  if (!isRunnable(skill.check)) throw new Error("not runnable");
  return { skill, check: skill.check };
}

function open(found: { skill: Skill; check: RunnableCheck }, props: { canPass?: boolean; onPassed?: () => void; onClose?: () => void } = {}) {
  const onPassed = props.onPassed ?? vi.fn();
  const onClose = props.onClose ?? vi.fn();
  render(<TestMode skill={found.skill} check={found.check} limit={null} canPass={props.canPass ?? true} onPassed={onPassed} onClose={onClose} />);
  return { onPassed, onClose };
}

const untimedHits = () => pick((c) => c.kind === "hits" && c.seconds === undefined && !c.perSide);

describe("TestMode with a hits check", () => {
  it("passes once enough hits are tapped and offers Mark as passed", () => {
    const found = untimedHits();
    const check = found.check as Extract<RunnableCheck, { kind: "hits" }>;
    const { onPassed } = open(found);
    for (let i = 0; i < check.needed; i++) fireEvent.click(screen.getByRole("button", { name: t.testMode.hit }));
    expect(screen.getByText(t.testMode.passed)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.testMode.markPassed }));
    expect(onPassed).toHaveBeenCalledTimes(1);
  });

  it("fails once too many misses make the goal unreachable", () => {
    const found = untimedHits();
    const check = found.check as Extract<RunnableCheck, { kind: "hits" }>;
    open(found);
    for (let i = 0; i <= check.attempts - check.needed; i++) fireEvent.click(screen.getByRole("button", { name: t.testMode.miss }));
    expect(screen.getByText(t.testMode.failed)).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.testMode.markPassed })).toBeNull();
  });

  it("says the skill is already passed instead of offering Mark as passed", () => {
    const found = untimedHits();
    const check = found.check as Extract<RunnableCheck, { kind: "hits" }>;
    open(found, { canPass: false });
    for (let i = 0; i < check.needed; i++) fireEvent.click(screen.getByRole("button", { name: t.testMode.hit }));
    expect(screen.getByText(t.testMode.alreadyPassed)).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.testMode.markPassed })).toBeNull();
  });
});

describe("closing", () => {
  it("closes from the overlay and the Close button before anything is tapped", () => {
    const { onClose } = open(untimedHits());
    fireEvent.click(document.querySelector(".test-overlay")!);
    fireEvent.click(screen.getByRole("button", { name: t.testMode.close }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("ignores an overlay tap once a result has been entered", () => {
    const { onClose } = open(untimedHits());
    fireEvent.click(screen.getByRole("button", { name: t.testMode.hit }));
    fireEvent.click(document.querySelector(".test-overlay")!);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("undoes the last tap and restarts from a clean state", () => {
    open(untimedHits());
    fireEvent.click(screen.getByRole("button", { name: t.testMode.hit }));
    fireEvent.click(screen.getByRole("button", { name: t.testMode.undoTap }));
    expect(screen.queryByRole("button", { name: t.testMode.undoTap })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.testMode.miss }));
    fireEvent.click(screen.getByRole("button", { name: t.testMode.restart }));
    expect(screen.queryByRole("button", { name: t.testMode.restart })).toBeNull();
  });
});

describe("TestMode with a count check", () => {
  it("counts taps up to the goal and passes", () => {
    const found = pick((c) => c.kind === "count" && !c.seconds && !c.inARow && !c.perSide);
    const check = found.check as Extract<RunnableCheck, { kind: "count" }>;
    open(found);
    for (let i = 0; i < check.needed; i++) fireEvent.click(screen.getByRole("button", { name: t.testMode.addLabel }));
    expect(screen.getByText(t.testMode.passed)).toBeTruthy();
  });
});

describe("a kept test that was running", () => {
  afterEach(() => vi.useRealTimers());

  function leaveAndComeBack(found: { skill: Skill; check: RunnableCheck }, start: string) {
    vi.useFakeTimers();
    const kept: TestRuns = new Map();
    const show = () => render(<TestMode skill={found.skill} check={found.check} limit={null} canPass onPassed={vi.fn()} onClose={vi.fn()} kept={kept} />);
    show();
    fireEvent.click(screen.getByRole("button", { name: start }));
    cleanup();
    act(() => void vi.advanceTimersByTime(3_600_000));
    show();
    act(() => void vi.advanceTimersByTime(500));
  }

  it("does not pass a hold that ran out while the test was closed", () => {
    leaveAndComeBack(pick((c) => c.kind === "hold"), t.testMode.start);
    expect(screen.queryByText(t.testMode.passed)).toBeNull();
    expect(screen.queryByText(t.testMode.sideDone)).toBeNull();
    expect(screen.getByRole("button", { name: t.testMode.start })).toBeTruthy();
  });

  it("gives no hit for a timed try that ran out while the test was closed", () => {
    leaveAndComeBack(pick((c) => c.kind === "hits" && c.seconds !== undefined), t.testMode.startTry);
    expect(document.querySelector(".test-number")!.textContent).toBe("0");
    expect(screen.getByRole("button", { name: t.testMode.startTry })).toBeTruthy();
  });
});
