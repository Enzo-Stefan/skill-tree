import type { RoutineExercise } from "../types";
import { forLevel } from "../lib/progress";
import { t } from "../i18n";

export function duration(s: number): string {
  if (s < 60) return `${s} s`;
  return s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)} min ${s % 60} s`;
}

export function exerciseAmount(ex: RoutineExercise, levelId: string | null): string {
  const sets = forLevel(ex.sets, levelId) ?? 1;
  if (ex.seconds) {
    const time = duration(forLevel(ex.seconds, levelId) ?? 0);
    return sets === 1 ? time : t.training.setsOf(sets, time);
  }
  const reps = ex.reps ? (forLevel(ex.reps, levelId) ?? 0) : 0;
  if (sets === 1) return t.training.repsOnly(reps);
  if (reps === 1) return t.training.setsOnly(sets);
  return t.training.setsReps(sets, reps);
}

export function exerciseLine(ex: RoutineExercise, levelId: string | null): string {
  const amount = exerciseAmount(ex, levelId);
  return ex.restSeconds > 0 ? `${amount} · ${t.training.rest(duration(ex.restSeconds))}` : amount;
}
