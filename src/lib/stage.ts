export type Stage = 0 | 1 | 2 | 3 | 4;

export const MAX_STAGE: Stage = 4;

const PASSED_FOR_STAGE = [0, 1, 3, 6, 10];

export const FEATURE_STAGE = {
  progress: 1,
  plan: 2,
  playerCard: 3,
  leaderboard: 4,
  personalBests: 4,
} as const;

export type Feature = keyof typeof FEATURE_STAGE;

const HIGH_KEY = "skill-tree:stage-high";
const ALL_KEY = "skill-tree:show-all";

export function stageFor(passed: number, hasLevel: boolean): Stage {
  let stage: Stage = 0;
  PASSED_FOR_STAGE.forEach((need, i) => {
    if (passed >= need) stage = i as Stage;
  });
  return hasLevel && stage < 3 ? 3 : stage;
}

export function can(stage: number, feature: Feature): boolean {
  return stage >= FEATURE_STAGE[feature];
}

export function effectiveStage(computed: Stage, high: Stage, showAll: boolean): Stage {
  return showAll ? MAX_STAGE : (Math.max(computed, high) as Stage);
}

export function loadStageHigh(): Stage {
  try {
    const n = Number(localStorage.getItem(HIGH_KEY));
    return Number.isInteger(n) && n >= 0 && n <= MAX_STAGE ? (n as Stage) : 0;
  } catch {
    return 0;
  }
}

export function saveStageHigh(stage: Stage): void {
  try {
    localStorage.setItem(HIGH_KEY, String(stage));
  } catch {
    // Storage can be blocked. The stage is then recomputed from progress each visit.
  }
}

export function loadShowAll(): boolean {
  try {
    return localStorage.getItem(ALL_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveShowAll(on: boolean): void {
  try {
    if (on) localStorage.setItem(ALL_KEY, "1");
    else localStorage.removeItem(ALL_KEY);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is closed.
  }
}
