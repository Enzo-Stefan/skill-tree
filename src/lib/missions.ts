import type { PerLevel, Routine, RoutineExercise, Skill, Tree } from "../types";
import { forLevel } from "./progress";
import type { PlanItem, WeekPlan } from "./plan";
import { missionKey } from "./xp";

export const SECONDS_PER_REP = 3;
const DEFAULT_PAUSE_MINUTES = 5;

export type Difficulty = "easy" | "medium" | "hard";

export interface MissionStep {
  kind: "warmUp" | "exercise" | "coolDown";
  name?: string;
  text: string;
  sets?: number;
  reps?: number;
  seconds?: number;
  restSeconds?: number;
  minutes: number;
  difficulty?: Difficulty;
}

export interface Mission {
  /** Stable for a day and skill: the key progress and the XP award use. */
  id: string;
  date: string;
  skillId: string;
  title: string;
  steps: MissionStep[];
  minutes: number;
  difficulty: Difficulty;
  heavy: boolean;
}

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

const levelsOf = (p: PerLevel | undefined, levelId: string | null) => (p ? forLevel(p, levelId) ?? undefined : undefined);

export function buildMission(tree: Tree, item: PlanItem, date: string, levelId: string | null): Mission | null {
  const skill: Skill | undefined = tree.skills.find((s) => s.id === item.skillId);
  const routine = skill?.routine;
  if (!skill || !routine) return null;
  const steps: MissionStep[] = [
    { kind: "warmUp", text: routine.warmUp, minutes: minutesInText(routine.warmUp) },
    ...routine.exercises.map((ex): MissionStep => {
      const minutes = exerciseMinutes(ex, levelId);
      return {
        kind: "exercise",
        name: ex.name,
        text: ex.howTo,
        sets: levelsOf(ex.sets, levelId),
        reps: levelsOf(ex.reps, levelId),
        seconds: levelsOf(ex.seconds, levelId),
        restSeconds: ex.restSeconds,
        minutes,
        difficulty: exerciseDifficulty(minutes),
      };
    }),
    { kind: "coolDown", text: routine.coolDown, minutes: minutesInText(routine.coolDown) },
  ];
  const minutes = steps.reduce((sum, s) => sum + s.minutes, 0);
  const heavy = Boolean(routine.heavy);
  return { id: `${date}:${skill.id}`, date, skillId: skill.id, title: skill.name, steps, minutes, difficulty: missionDifficulty(minutes, heavy), heavy };
}

// ---- Ticking steps ----

export type MissionTicks = Record<string, number[]>;

export function toggleStep(ticks: MissionTicks, mission: Mission, step: number): MissionTicks {
  if (!Number.isInteger(step) || step < 0 || step >= mission.steps.length) return ticks;
  const current = new Set(ticks[mission.id] ?? []);
  if (current.has(step)) current.delete(step);
  else current.add(step);
  return { ...ticks, [mission.id]: [...current].sort((a, b) => a - b) };
}

export function stepsDone(ticks: MissionTicks, mission: Mission): number {
  return new Set((ticks[mission.id] ?? []).filter((i) => i >= 0 && i < mission.steps.length)).size;
}

export function missionComplete(ticks: MissionTicks, mission: Mission): boolean {
  return mission.steps.length > 0 && stepsDone(ticks, mission) === mission.steps.length;
}

export function missionAwardKey(mission: Mission): string {
  return missionKey(mission.date, mission.skillId);
}

export function cleanTicks(raw: unknown, missions: Mission[]): MissionTicks {
  if (typeof raw !== "object" || raw === null) return {};
  const out: MissionTicks = {};
  for (const m of missions) {
    const list = (raw as Record<string, unknown>)[m.id];
    if (!Array.isArray(list)) continue;
    const steps = [...new Set(list.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < m.steps.length))].sort((a, b) => a - b);
    if (steps.length) out[m.id] = steps;
  }
  return out;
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
