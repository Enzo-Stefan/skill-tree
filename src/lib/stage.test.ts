// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { can, effectiveStage, loadShowAll, loadStageHigh, saveShowAll, saveStageHigh, stageFor } from "./stage";
import { TABS, visibleTabs } from "../components/tabs";

beforeEach(() => localStorage.clear());

describe("stageFor", () => {
  it("never decreases as skills are passed", () => {
    let last = 0;
    for (let n = 0; n <= 40; n++) {
      const s = stageFor(n, false);
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
  });

  it("steps at 1, 3, 6 and 10 passed skills", () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10].map((n) => stageFor(n, false))).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });

  it("jumps to the card stage once a level is chosen", () => {
    expect(stageFor(0, true)).toBe(3);
    expect(stageFor(12, true)).toBe(4);
  });
});

describe("effectiveStage", () => {
  it("keeps the highest stage reached", () => {
    expect(effectiveStage(0, 3, false)).toBe(3);
    expect(effectiveStage(4, 2, false)).toBe(4);
  });

  it("shows everything when asked", () => {
    expect(effectiveStage(0, 0, true)).toBe(4);
  });
});

describe("visibleTabs", () => {
  it("starts with Train, Areas and Settings", () => {
    expect(visibleTabs(0)).toEqual(["train", "areas", "settings"]);
  });

  it("adds Progress at stage 1 and Plan at stage 2, keeping tab order", () => {
    expect(visibleTabs(1)).toEqual(["train", "areas", "progress", "settings"]);
    expect(visibleTabs(2)).toEqual(TABS);
  });
});

describe("can", () => {
  it("gates the card, leaderboard and bests", () => {
    expect(can(2, "playerCard")).toBe(false);
    expect(can(3, "playerCard")).toBe(true);
    expect(can(2, "leaderboard")).toBe(false);
    expect(can(3, "leaderboard")).toBe(true);
    expect(can(4, "personalBests")).toBe(true);
  });
});

describe("storage", () => {
  it("round-trips the high-water mark and ignores junk", () => {
    expect(loadStageHigh()).toBe(0);
    saveStageHigh(3);
    expect(loadStageHigh()).toBe(3);
    localStorage.setItem("skill-tree:stage-high:guest", "9");
    expect(loadStageHigh()).toBe(0);
  });

  it("round-trips the show-all switch", () => {
    expect(loadShowAll()).toBe(false);
    saveShowAll(true);
    expect(loadShowAll()).toBe(true);
    saveShowAll(false);
    expect(loadShowAll()).toBe(false);
  });
});

describe("activity and accounts", () => {
  it("gives every tab to a player with existing activity", () => {
    expect(stageFor(0, false, true)).toBe(4);
  });

  it("keeps the stage per account", () => {
    saveStageHigh(3, "a");
    expect(loadStageHigh("a")).toBe(3);
    expect(loadStageHigh("b")).toBe(0);
    expect(loadStageHigh()).toBe(0);
    saveShowAll(true, "a");
    expect(loadShowAll("a")).toBe(true);
    expect(loadShowAll("b")).toBe(false);
  });
});
