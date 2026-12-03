import type { Routine, RoutineExercise, Tree } from "../types";
import { forLevel } from "./progress";
import type { WeekPlan } from "./plan";
import { missionKey } from "./xp";

export const SECONDS_PER_REP = 3;
const DEFAULT_PAUSE_MINUTES = 5;

export type Difficulty = "easy" | "medium" | "hard";

export function minutesInText(text: string): number {
  const m = /(\d+)(?:\s*(?:to|-|–)\s*\d+)?\s*(?:min|minute|minutes)\b/i.exec(text);
  return m ? Number(m[1]) : DEFAULT_PAUSE_MINUTES;
}

export function exerciseMinutes(ex: RoutineExercise, levelId: string | null): number {
  const sets = forLevel(ex.sets, levelId) ?? 1;
  const seconds = ex.seconds ? forLevel(ex.seconds, levelId) : null;
  const reps = ex.reps ? forLevel(ex.reps, levelId) : null;
  const perSet = seconds ?? (reps ?? 0) * SECONDS_PER_REP;
  const total = sets * perSet + Math.max(0, sets - 1) * ex.restSeconds;
  return Math.max(1, Math.ceil(total / 60));
}

export function exerciseDifficulty(minutes: number): Difficulty {
  return minutes < 4 ? "easy" : minutes < 8 ? "medium" : "hard";
}

export function missionDifficulty(minutes: number, heavy: boolean): Difficulty {
  const base: Difficulty = minutes <= 20 ? "easy" : minutes <= 35 ? "medium" : "hard";
  return heavy && base === "easy" ? "medium" : base;
}

export function sessionEstimate(routine: Routine, levelId: string | null, heavy = Boolean(routine.heavy)): { minutes: number; difficulty: Difficulty } {
  const minutes = minutesInText(routine.warmUp) + routine.exercises.reduce((sum, ex) => sum + exerciseMinutes(ex, levelId), 0) + minutesInText(routine.coolDown);
  return { minutes, difficulty: missionDifficulty(minutes, heavy) };
}

// ---- Missions from the Training screen's own ticks ----

export const exerciseTickKey = (day: string, skillId: string, index: number) => `${day}|${skillId}|${index}`;

export function completedMissionKeys(tree: Tree, plan: WeekPlan, ticks: Set<string>, today: string): string[] {
  const day = plan.days.find((d) => d.date === today);
  if (!day || day.rest) return [];
  const keys: string[] = [];
  for (const item of day.items) {
    const exercises = tree.skills.find((s) => s.id === item.skillId)?.routine?.exercises ?? [];
    if (exercises.length > 0 && exercises.every((_, i) => ticks.has(exerciseTickKey(today, item.skillId, i)))) keys.push(missionKey(today, item.skillId));
  }
  return keys;
}
