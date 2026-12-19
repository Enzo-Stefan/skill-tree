// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { football as tree } from "../data/football";
import { t } from "../i18n";
import { loadCelebrated } from "../lib/celebration";
import type { XpState } from "../lib/useXp";
import { useSkillActions } from "./useSkillActions";

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const root = tree.skills.find((s) => s.requires.length === 0)!;
const child = tree.skills.find((s) => s.requires.includes(root.id))!;

function setup(initial: string[], over: { sheetOpen?: boolean; retest?: string } = {}) {
  const fns = {
    recordPassDay: vi.fn(),
    recordPass: vi.fn(),
    retest: vi.fn(() => over.retest ?? "ok"),
    celebrate: vi.fn(),
    dismissCelebration: vi.fn(),
    markTrainedToday: vi.fn(),
    showToast: vi.fn(),
    setScrollTo: vi.fn(),
    closeSheet: vi.fn(),
    focusSkill: vi.fn(),
  };
  const hook = renderHook(() => {
    const [done, setDone] = useState(new Set(initial));
    const actions = useSkillActions({
      tree,
      done,
      setDone,
      playerLevelId: null,
      playerStep: 0,
      today: "2026-11-26",
      xp: { recordPassDay: fns.recordPassDay, recordPass: fns.recordPass, retest: fns.retest } as unknown as XpState,
      celebrate: fns.celebrate,
      dismissCelebration: fns.dismissCelebration,
      markTrainedToday: fns.markTrainedToday,
      showToast: fns.showToast,
      setScrollTo: fns.setScrollTo,
      sheetOpen: over.sheetOpen ?? false,
      closeSheet: fns.closeSheet,
      focusSkill: fns.focusSkill,
    });
    return { done, ...actions };
  });
  return { ...hook, fns };
}

describe("useSkillActions", () => {
  it("complete marks the skill done, records XP, trains today, reveals what it unlocked and toasts with Undo", () => {
    const { result, fns } = setup([]);
    act(() => result.current.complete(root.id));
    expect(result.current.done.has(root.id)).toBe(true);
    expect(fns.recordPassDay).toHaveBeenCalledWith(root.id, "2026-11-26");
    expect(fns.recordPass).toHaveBeenCalledWith(root.id, expect.any(Number));
    expect(fns.markTrainedToday).toHaveBeenCalledTimes(1);
    expect(fns.setScrollTo).toHaveBeenCalledTimes(1);
    expect(fns.closeSheet).not.toHaveBeenCalled();
    const [text, action] = fns.showToast.mock.calls[0];
    expect(text).toContain(root.name);
    expect(action.label).toBe(t.app.undo);
    expect(action.accessibleLabel).toBe(t.app.undoPass(root.name));
  });

  it("complete closes the sheet only when one is open", () => {
    const { result, fns } = setup([], { sheetOpen: true });
    act(() => result.current.complete(root.id));
    expect(fns.closeSheet).toHaveBeenCalledWith(root.id);
  });

  it("the toast's Undo takes the skill back out of done and says so", () => {
    const { result, fns } = setup([]);
    act(() => result.current.complete(root.id));
    const action = fns.showToast.mock.calls[0][1];
    act(() => action.run());
    expect(result.current.done.has(root.id)).toBe(false);
    expect(fns.showToast).toHaveBeenLastCalledWith(t.app.undone(root.name));
    expect(fns.focusSkill).toHaveBeenCalledWith(root.id);
    expect(fns.dismissCelebration).toHaveBeenCalled();
  });

  it("Undo refuses while a skill that needs this one is passed, and names it", () => {
    const { result, fns } = setup([]);
    act(() => result.current.complete(root.id));
    const rootUndo = fns.showToast.mock.calls[0][1];
    act(() => result.current.complete(child.id));
    fns.showToast.mockClear();
    act(() => rootUndo.run());
    expect(result.current.done.has(root.id)).toBe(true);
    expect(fns.showToast).toHaveBeenCalledWith(t.panel.undoFirst([child.name]));
  });

  it("undo drops the skill and settles the celebration state", () => {
    const { result, fns } = setup([root.id]);
    act(() => result.current.undo(root.id));
    expect(result.current.done.has(root.id)).toBe(false);
    expect(fns.dismissCelebration).toHaveBeenCalledTimes(1);
    expect(loadCelebrated(tree.id)).toBeDefined();
  });

  it.each([
    ["silver", t.app.masterySilver(root.name)],
    ["gold", t.app.masteryGold(root.name)],
    ["maxed", t.app.masteryMaxed],
    ["tooSoon", t.app.masteryTooSoon],
  ])("retest %s toasts the matching message", (outcome, message) => {
    const { result, fns } = setup([root.id], { retest: outcome });
    act(() => result.current.retest(root.id));
    expect(fns.retest).toHaveBeenCalledWith(root.id, expect.any(Number));
    expect(fns.showToast).toHaveBeenCalledWith(message);
  });

  it("retest stays silent when nothing was earned", () => {
    const { result, fns } = setup([root.id], { retest: "none" });
    act(() => result.current.retest(root.id));
    expect(fns.showToast).not.toHaveBeenCalled();
  });
});
