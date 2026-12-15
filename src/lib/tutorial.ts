import type { Tree } from "../types";
import { loadPlayerLevel, loadProgress } from "./progress";
import { loadPracticeDays } from "./streak";

export const TUTORIAL_KEY = "skill-tree:tutorial-seen";

export function saveTutorialSeen(): void {
  try {
    localStorage.setItem(TUTORIAL_KEY, "1");
  } catch {
    // Storage can be blocked. Then the tutorial is shown again next visit.
  }
}

/** A first-time player: never shown the tutorial, and nothing saved in any tree. */
export function tutorialDue(trees: Tree[]): boolean {
  try {
    if (localStorage.getItem(TUTORIAL_KEY) === "1") return false;
  } catch {
    return false;
  }
  return trees.every((tree) => loadProgress(tree).size === 0 && !loadPlayerLevel(tree) && loadPracticeDays(tree.id).length === 0);
}
