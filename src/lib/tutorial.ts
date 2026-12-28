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

/** The screens with their own short tip, shown the first time each one is opened. */
export const TIP_SCREENS = ["progress", "areas", "plan", "career", "leaderboard", "settings"] as const;
export type TipScreen = (typeof TIP_SCREENS)[number];

const tipKey = (screen: TipScreen) => `skill-tree:tip-seen:${screen}`;
// Only used when storage can't be written, so a tip isn't repeated all visit long.
const unsaved = new Set<TipScreen>();

export function screenTipSeen(screen: TipScreen): boolean {
  if (unsaved.has(screen)) return true;
  try {
    return localStorage.getItem(tipKey(screen)) === "1";
  } catch {
    return false;
  }
}

export function saveScreenTipSeen(screen: TipScreen): void {
  try {
    localStorage.setItem(tipKey(screen), "1");
  } catch {
    unsaved.add(screen);
  }
}

export function resetScreenTips(): void {
  unsaved.clear();
  try {
    TIP_SCREENS.forEach((screen) => localStorage.removeItem(tipKey(screen)));
  } catch {
    // Storage can be blocked. Then there was nothing saved to remove.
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
