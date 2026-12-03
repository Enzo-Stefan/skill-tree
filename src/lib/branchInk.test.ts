import { describe, expect, it } from "vitest";
import { branchInk } from "./branchInk";

describe("branchInk", () => {
  it("renders the football branch inks at the dark lightness plus each branch's offset", () => {
    expect(branchInk("#03b7da", 0.04)).toBe("rgb(95, 221, 255)");
    expect(branchInk("#f2c14e", 0.04)).toBe("rgb(238, 197, 105)");
    expect(branchInk("#ff9a62", -0.04)).toBe("rgb(239, 153, 107)");
    expect(branchInk("#ff5cc7", 0)).toBe("rgb(244, 158, 209)");
    expect(branchInk("#a99bff", -0.04)).toBe("rgb(174, 164, 249)");
    expect(branchInk("#5fd39a", -0.04)).toBe("rgb(101, 200, 150)");
  });

  it("keeps neutral input neutral and falls back to grey for non-hex input", () => {
    expect(branchInk("#ffffff")).toBe("rgb(190, 190, 190)");
    expect(branchInk("red")).toBe("rgb(140, 140, 140)");
  });
});
