import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { heldKeys, passCelebration } from "./celebration";
import { newlyUnlocked } from "./progress";

const start = football.skills.find((s) => s.requires.length === 0)!;
const branch = football.branches[0];
const inBranch = football.skills.filter((s) => s.branch === branch.id);
const last = inBranch[inBranch.length - 1];
const allBut = new Set([start.id, ...inBranch.filter((s) => s !== last).map((s) => s.id)]);
/** The football tree with one rank threshold only where a test puts it. */
const ranked = (at: number) => ({ ...football, levels: [{ at: 0, name: "Low" }, { at, name: "High" }] });

describe("passCelebration", () => {
  it("lists what a plain pass unlocks", () => {
    const tree = ranked(999);
    expect(passCelebration(tree, new Set(), start.id)).toEqual({
      skillId: start.id,
      unlocked: newlyUnlocked(tree, new Set(), start.id).map((s) => s.id),
      branch: null,
      rank: null,
      keys: [],
    });
  });

  it("is nothing for a skill already passed, or one not in the tree", () => {
    expect(passCelebration(football, new Set([start.id]), start.id)).toBeNull();
    expect(passCelebration(football, new Set(), "nope")).toBeNull();
  });

  it("marks the branch only on the pass that completes it", () => {
    const tree = ranked(999);
    expect(passCelebration(tree, allBut, last.id)?.branch).toBe(branch.name);
    expect(passCelebration(tree, new Set([start.id]), inBranch[0].id)?.branch).toBeNull();
  });

  it("marks the rank only on the pass that reaches it", () => {
    expect(passCelebration(ranked(1), new Set(), start.id)?.rank).toBe("High");
    expect(passCelebration(ranked(1), new Set([start.id]), inBranch[0].id)?.rank).toBeNull();
  });

  it("leaves out a branch or rank already celebrated", () => {
    const tree = ranked(allBut.size + 1);
    const first = passCelebration(tree, allBut, last.id)!;
    expect(passCelebration(tree, allBut, last.id, new Set(first.keys))).toMatchObject({ branch: null, rank: null, keys: [] });
    expect(heldKeys(tree, new Set(allBut).add(last.id))).toEqual(first.keys);
  });

  it("reports a branch and a rank reached by the same pass", () => {
    expect(passCelebration(ranked(allBut.size + 1), allBut, last.id)).toMatchObject({ branch: branch.name, rank: "High" });
  });
});
