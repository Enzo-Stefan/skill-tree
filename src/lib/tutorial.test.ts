// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { savePlayerLevel, saveProgress } from "./progress";
import { savePracticeDays } from "./streak";
import { resetScreenTips, saveScreenTipSeen, saveTutorialSeen, screenTipSeen, TIP_SCREENS, tutorialDue } from "./tutorial";

const trees = [football, weights];

describe("tutorialDue", () => {
  beforeEach(() => localStorage.clear());

  it("is true on a fresh device and false once seen", () => {
    expect(tutorialDue(trees)).toBe(true);
    saveTutorialSeen();
    expect(tutorialDue(trees)).toBe(false);
  });

  it.each([
    ["a passed skill", () => saveProgress(weights.id, new Set([weights.skills[0].id]))],
    ["a level", () => savePlayerLevel(football.id, football.playerLevels![0].id)],
    ["a training day", () => savePracticeDays(weights.id, ["2026-11-20"])],
  ])("is false with %s in any area", (_, save) => {
    save();
    expect(tutorialDue(trees)).toBe(false);
  });
});

describe("screen tips", () => {
  beforeEach(() => localStorage.clear());

  it("remembers each screen on its own, until reset", () => {
    expect(screenTipSeen("progress")).toBe(false);
    saveScreenTipSeen("progress");
    expect(screenTipSeen("progress")).toBe(true);
    expect(screenTipSeen("career")).toBe(false);
    saveScreenTipSeen("career");
    resetScreenTips();
    expect(TIP_SCREENS.filter(screenTipSeen)).toEqual([]);
  });

  it("is not shown twice in a visit when storage can't be written", () => {
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    saveScreenTipSeen("plan");
    expect(screenTipSeen("plan")).toBe(true);
    resetScreenTips();
    expect(screenTipSeen("plan")).toBe(false);
    write.mockRestore();
  });
});
