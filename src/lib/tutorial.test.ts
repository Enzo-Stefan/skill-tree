// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { football } from "../data/football";
import { weights } from "../data/weights";
import { savePlayerLevel, saveProgress } from "./progress";
import { savePracticeDays } from "./streak";
import { saveTutorialSeen, tutorialDue } from "./tutorial";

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
