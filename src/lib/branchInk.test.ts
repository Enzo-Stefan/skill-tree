import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { branchInk } from "./branchInk";

describe("branchInk", () => {
  it("renders the shipped football branches at the dark lightness plus each branch's offset", () => {
    const inks = football.branches.map((br) => [br.name, br.color, br.lightness, branchInk(br.color, br.lightness)]);
    expect(inks).toEqual([
      ["Ball Control", "#03b7da", 0.02, "rgb(87, 215, 248)"],
      ["Passing", "#f2c14e", 0.03, "rgb(235, 193, 102)"],
      ["Dribbling", "#ff9a62", -0.04, "rgb(239, 153, 107)"],
      ["Shooting", "#ff5cc7", 0, "rgb(244, 158, 209)"],
      ["Defending", "#a99bff", -0.04, "rgb(174, 164, 249)"],
      ["Fitness", "#5fd39a", -0.04, "rgb(101, 200, 150)"],
    ]);
  });

  it("keeps neutral input neutral and falls back to grey for non-hex input", () => {
    expect(branchInk("#ffffff")).toBe("rgb(190, 190, 190)");
    expect(branchInk("red")).toBe("rgb(140, 140, 140)");
  });
});
