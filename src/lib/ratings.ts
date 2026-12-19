import type { Tree } from "../types";
import { STEPS_PER_LEVEL } from "./progress";

export const MAX_RATING = 99;
export const SKILLS_POINTS = 60;
export const LEVEL_POINTS = 25;
export const MASTERY_POINTS = 14;
export const RATING_FLOOR = 0;
export const LEVEL_FULL_AT_SHARE = 1 / 3;

export type Mastery = "bronze" | "silver" | "gold";
const MASTERY_VALUE: Record<Mastery, number> = { bronze: 1 / 3, silver: 2 / 3, gold: 1 };

function tierWeight(row: number): number {
  if (row <= 1) return 1;
  if (row === 2) return 1.5;
  if (row === 3) return 2;
  return 2.5;
}

export interface RatingInput {
  tree: Tree;
  done: Set<string>;
  levelStep: number;
  mastery?: Record<string, Mastery>;
}

export interface Ratings {
  branches: Record<string, number>;
  overall: number;
}

export function levelStepOf(tree: Tree, levelId: string | null, step: number): number {
  const index = (tree.playerLevels ?? []).findIndex((l) => l.id === levelId);
  if (index < 0) return 0;
  return Math.min(index * STEPS_PER_LEVEL + Math.min(STEPS_PER_LEVEL, Math.max(1, Math.round(step))), (tree.playerLevels ?? []).length * STEPS_PER_LEVEL);
}

export function levelStepName(tree: Tree, levelStep: number): string | null {
  const level = (tree.playerLevels ?? [])[Math.floor((levelStep - 1) / STEPS_PER_LEVEL)];
  return level ? `${level.name} ${((levelStep - 1) % STEPS_PER_LEVEL) + 1}` : null;
}

function branchScore(input: RatingInput, branchId: string): number {
  const skills = input.tree.skills.filter((s) => s.branch === branchId);
  if (skills.length === 0) return 0;
  const total = skills.reduce((sum, s) => sum + tierWeight(s.row), 0);
  const got = skills.filter((s) => input.done.has(s.id)).reduce((sum, s) => sum + tierWeight(s.row), 0);
  const share = got / total;
  const steps = Math.max(1, (input.tree.playerLevels ?? []).length) * STEPS_PER_LEVEL;
  const levelPart = LEVEL_POINTS * (Math.min(steps, Math.max(0, input.levelStep)) / steps) * Math.min(1, share / LEVEL_FULL_AT_SHARE);
  const masteryAverage = skills.reduce((sum, s) => sum + (input.done.has(s.id) && input.mastery?.[s.id] ? MASTERY_VALUE[input.mastery[s.id]!] : 0), 0) / skills.length;
  const raw = SKILLS_POINTS * share + levelPart + MASTERY_POINTS * masteryAverage;
  return Math.min(MAX_RATING, raw);
}

export function computeRatings(input: RatingInput): Ratings {
  const branches: Record<string, number> = {};
  for (const b of input.tree.branches) {
    const raw = branchScore(input, b.id);
    branches[b.id] = Math.min(MAX_RATING, Math.round(RATING_FLOOR + ((MAX_RATING - RATING_FLOOR) * raw) / MAX_RATING));
  }
  const values = Object.values(branches);
  const overall = values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : 0;
  return { branches, overall };
}
