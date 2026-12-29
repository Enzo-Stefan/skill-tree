import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TOUR_STEPS } from "./components/tour";

const css = readFileSync("src/ux.css", "utf8");

describe("the narrow side rail", () => {
  const rail = css.slice(css.indexOf("/* The narrow side rail"), css.indexOf("/* Very large text can make a dialog"));

  it("keeps screen-reader text hidden", () => {
    expect(rail).toContain("span:not(.tabbar-new):not(.sr-only)");
  });

  it("widens with the text instead of breaking a name", () => {
    expect(rail).toContain("--rail-w: max(72px, 4.5rem)");
    expect(rail).not.toContain("overflow-wrap: anywhere");
  });
});

describe("the tour on a skill", () => {
  it("points at the name, then the test below it, so it never jumps back up", () => {
    expect(TOUR_STEPS.filter((s) => s.screen === "skill").map((s) => s.target)).toEqual([".panel h2", ".panel .test"]);
  });
});
