import { describe, expect, it } from "vitest";
import { barTab, menuTabs, TABS, type Tab } from "./tabs";

describe("tab bar mapping", () => {
  it("lists the three bar items in order", () => {
    expect(TABS).toEqual(["train", "progress", "menu"]);
  });

  it("highlights Train for Train and Areas and keeps the bar items on themselves", () => {
    expect(barTab("train")).toBe("train");
    expect(barTab("areas")).toBe("train");
    expect(barTab("progress")).toBe("progress");
    expect(barTab("menu")).toBe("menu");
  });

  it("highlights Menu for screens opened from the menu", () => {
    const fromMenu: Tab[] = ["stats", "plan", "career", "leaderboard", "settings"];
    for (const tab of fromMenu) expect(barTab(tab)).toBe("menu");
  });

  it("unlocks Career at stage 3 together with the leaderboard, not before", () => {
    expect(menuTabs(2, true)).not.toContain("career");
    expect(menuTabs(3, false)).toContain("career");
    expect(menuTabs(3, false)).not.toContain("leaderboard");
    expect(menuTabs(3, true)).toEqual(["stats", "plan", "career", "leaderboard", "settings"]);
  });
});
