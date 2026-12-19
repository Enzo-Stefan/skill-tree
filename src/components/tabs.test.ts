import { describe, expect, it } from "vitest";
import { barTab, TABS, type Tab } from "./tabs";

describe("tab bar mapping", () => {
  it("lists the three bar items in order", () => {
    expect(TABS).toEqual(["areas", "progress", "menu"]);
  });

  it("highlights Areas for Train and keeps the bar items on themselves", () => {
    expect(barTab("train")).toBe("areas");
    expect(barTab("areas")).toBe("areas");
    expect(barTab("progress")).toBe("progress");
    expect(barTab("menu")).toBe("menu");
  });

  it("highlights Menu for screens opened from the menu", () => {
    const fromMenu: Tab[] = ["plan", "career", "leaderboard", "settings"];
    for (const tab of fromMenu) expect(barTab(tab)).toBe("menu");
  });
});
