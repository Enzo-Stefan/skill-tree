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
  /** What to record as celebrated, so an undo and re-pass doesn't show it again. */
  keys: string[];
}

/** How long a celebration stays up. Covers every --dur-celebrate-* and --delay-celebrate-* token. */
export const CELEBRATION_MS = 2400;

const branchKey = (branchId: string) => `branch:${branchId}`;
const rankKey = (at: number) => `rank:${at}`;
const branchComplete = (tree: Tree, done: Set<string>, branchId: string) => tree.skills.every((s) => s.branch !== branchId || done.has(s.id));

/** The keys of every completed branch and reached rank in `done`. Recorded on undo, as the player has had them. */
export function heldKeys(tree: Tree, done: Set<string>): string[] {
  return [
    ...tree.branches.filter((b) => branchComplete(tree, done, b.id)).map((b) => branchKey(b.id)),
    ...tree.levels.filter((l) => l.at > 0 && done.size >= l.at).map((l) => rankKey(l.at)),
  ];
}

const storageKey = (treeId: string) => `skill-tree:${treeId}:celebrated`;

export function loadCelebrated(treeId: string): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey(treeId)) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter((k): k is string => typeof k === "string") : []);
  } catch {
    return new Set();
  }
}

export function markCelebrated(treeId: string, keys: string[]): void {
  if (keys.length === 0) return;
  try {
    localStorage.setItem(storageKey(treeId), JSON.stringify([...new Set([...loadCelebrated(treeId), ...keys])]));
  } catch {
    // Storage can be blocked. A re-pass may then celebrate again.
  }
}

/** Used by Reset: everything can be celebrated again. */
export function clearCelebrated(treeId: string): void {
  try {
    localStorage.removeItem(storageKey(treeId));
  } catch {
    // Storage can be blocked, and then nothing was recorded.
  }
}

/**
 * The celebration for passing `skillId` when `done` was passed before it. Null if it was already passed.
 * A branch or rank in `seen` is left out. Only call this for a pass the player has just made: loading,
 * syncing and undoing are not passes.
 */
export function passCelebration(tree: Tree, done: Set<string>, skillId: string, seen: ReadonlySet<string> = new Set()): Celebration | null {
  const skill = tree.skills.find((s) => s.id === skillId);
  if (!skill || done.has(skillId)) return null;
  const after = new Set(done).add(skillId);
  const branch = tree.branches.find((b) => b.id === skill.branch);
  const completed = branch && branchComplete(tree, after, branch.id) && !seen.has(branchKey(branch.id)) ? branch : null;
  const rankBefore = tree.levels.indexOf(levelInfo(tree.levels, done.size).current);
  const rankAfter = levelInfo(tree.levels, after.size).current;
  const reached = tree.levels.indexOf(rankAfter) > rankBefore && !seen.has(rankKey(rankAfter.at)) ? rankAfter : null;
  return {
    skillId,
    unlocked: newlyUnlocked(tree, done, skillId).map((s) => s.id),
    branch: completed?.name ?? null,
    rank: reached?.name ?? null,
    keys: [...(completed ? [branchKey(completed.id)] : []), ...(reached ? [rankKey(reached.at)] : [])],
  };
}
