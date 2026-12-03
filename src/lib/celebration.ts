import type { Tree } from "../types";
import { levelInfo, newlyUnlocked } from "./progress";

/** What a new pass is worth celebrating. */
export interface Celebration {
  skillId: string;
  /** Skills this pass opened. */
  unlocked: string[];
  /** The branch this pass completed, or null. */
  branch: string | null;
  /** The name of the rank this pass reached, or null if the rank did not go up. */
  rank: string | null;
}

/** How long a celebration stays up. Covers every --dur-celebrate-* and --delay-celebrate-* token. */
export const CELEBRATION_MS = 2400;

/**
 * The celebration for passing `skillId` when `done` was passed before it. Null if it was already passed.
 * Only call this for a pass the player has just made: loading, syncing and undoing are not passes.
 */
export function passCelebration(tree: Tree, done: Set<string>, skillId: string): Celebration | null {
  const skill = tree.skills.find((s) => s.id === skillId);
  if (!skill || done.has(skillId)) return null;
  const after = new Set(done).add(skillId);
  const branch = tree.branches.find((b) => b.id === skill.branch);
  const completed = branch && tree.skills.every((s) => s.branch !== branch.id || after.has(s.id));
  const rankBefore = tree.levels.indexOf(levelInfo(tree.levels, done.size).current);
  const rankAfter = levelInfo(tree.levels, after.size).current;
  return {
    skillId,
    unlocked: newlyUnlocked(tree, done, skillId).map((s) => s.id),
    branch: completed ? branch.name : null,
    rank: tree.levels.indexOf(rankAfter) > rankBefore ? rankAfter.name : null,
  };
}
