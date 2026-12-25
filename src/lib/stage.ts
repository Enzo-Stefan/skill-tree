export type Stage = 0 | 1 | 2 | 3 | 4;

export const MAX_STAGE: Stage = 4;

const PASSED_FOR_STAGE = [0, 1, 3, 6, 10];

export const FEATURE_STAGE = {
  progress: 1,
  plan: 2,
  playerCard: 3,
  career: 3,
  leaderboard: 3,
  personalBests: 4,
} as const;

export type Feature = keyof typeof FEATURE_STAGE;

const HIGH_KEY = "skill-tree:stage-high";
const ALL_KEY = "skill-tree:show-all";

function keyFor(base: string, accountId: string | null): string {
  return `${base}:${accountId ?? "guest"}`;
}

export function stageFor(passed: number, hasLevel: boolean, hasActivity = false): Stage {
  if (hasActivity) return MAX_STAGE;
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

export function loadStageHigh(accountId: string | null = null): Stage {
  try {
    const n = Number(localStorage.getItem(keyFor(HIGH_KEY, accountId)));
    return Number.isInteger(n) && n >= 0 && n <= MAX_STAGE ? (n as Stage) : 0;
  } catch {
    return 0;
  }
}

export function hasStoredStage(accountId: string | null = null): boolean {
  try {
    return localStorage.getItem(keyFor(HIGH_KEY, accountId)) !== null;
  } catch {
    return false;
  }
}

export function saveStageHigh(stage: Stage, accountId: string | null = null): void {
  try {
    localStorage.setItem(keyFor(HIGH_KEY, accountId), String(stage));
  } catch {
    // Storage can be blocked. The stage is then recomputed from progress each visit.
  }
}

export function loadShowAll(accountId: string | null = null): boolean {
  try {
    return localStorage.getItem(keyFor(ALL_KEY, accountId)) === "1";
  } catch {
    return false;
  }
}

export function saveShowAll(on: boolean, accountId: string | null = null): void {
  try {
    if (on) localStorage.setItem(keyFor(ALL_KEY, accountId), "1");
    else localStorage.removeItem(keyFor(ALL_KEY, accountId));
  } catch {
    // Storage can be blocked. The choice then lasts until the page is closed.
  }
}

export interface ActivityData {
  practiceDays: readonly unknown[];
  streakSince: string | null;
  sessions: readonly unknown[];
  liftLog: readonly unknown[];
  results: readonly unknown[];
}

export const NO_ACTIVITY: ActivityData = { practiceDays: [], streakSince: null, sessions: [], liftLog: [], results: [] };

/** True when `saved` holds activity that `local` (what is already on this device) does not. */
export function hasNewActivity(saved: ActivityData, local: ActivityData): boolean {
  const unseen = (a: readonly unknown[], b: readonly unknown[]) => {
    const known = new Set(b.map((x) => JSON.stringify(x)));
    return a.some((x) => !known.has(JSON.stringify(x)));
  };
  return (
    unseen(saved.practiceDays, local.practiceDays) ||
    unseen(saved.sessions, local.sessions) ||
    unseen(saved.liftLog, local.liftLog) ||
    unseen(saved.results, local.results) ||
    (saved.streakSince !== null && saved.streakSince !== local.streakSince)
  );
}
