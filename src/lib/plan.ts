import type { Skill, Tree } from "../types";
import { forLevel, skillState } from "./progress";
import { dayKey, weekOf, type DayKey } from "./streak";

export const DEFAULT_DAY_MINUTES = 60;
export const MIN_DAY_MINUTES = 15;
export const MAX_DAY_MINUTES = 180;
export const SUNDAY = 6;
export const DEFAULT_REST_DAYS: readonly number[] = [SUNDAY];

export interface PlanItem {
  skillId: string;
  minutes: number;
  heavy: boolean;
}

export interface PlanDay {
  date: DayKey;
  rest: boolean;
  items: PlanItem[];
  minutes: number;
}

export interface WeekPlan {
  days: PlanDay[];
  unplaced: PlanItem[];
}

export function skillsToPlan(tree: Tree, done: Set<string>, added: string[] = []): Skill[] {
  const extra = new Set(added);
  return tree.skills.filter((s) => s.routine && !done.has(s.id) && (skillState(s, done) === "available" || extra.has(s.id)));
}

export function cleanDayMinutes(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return DEFAULT_DAY_MINUTES;
  return Math.min(MAX_DAY_MINUTES, Math.max(MIN_DAY_MINUTES, Math.round(n)));
}

function addDays(day: DayKey, n: number): DayKey {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export function buildWeekPlan(
  skills: Skill[],
  levelId: string | null,
  today: DayKey,
  dayMinutes = DEFAULT_DAY_MINUTES,
  restDays: readonly number[] = DEFAULT_REST_DAYS,
): WeekPlan {
  const limit = cleanDayMinutes(dayMinutes);
  const rest = new Set(cleanRestDays(restDays));
  const monday = weekOf(today);
  const days: PlanDay[] = Array.from({ length: 7 }, (_, i) => ({ date: addDays(monday, i), rest: rest.has(i), items: [], minutes: 0 }));
  const unplaced: PlanItem[] = [];
  const hasHeavy = (i: number) => i >= 0 && i < 7 && days[i].items.some((it) => it.heavy);

  const order = new Map(skills.map((s, i) => [s.id, i]));
  const queue = skills
    .filter((s) => s.routine)
    .map((s) => ({ skill: s, minutes: forLevel(s.routine!.minutes, levelId) ?? 0, sessions: Math.min(7, Math.max(1, s.routine!.sessionsPerWeek)) }))
    .sort((a, b) => b.sessions - a.sessions || b.minutes - a.minutes || order.get(a.skill.id)! - order.get(b.skill.id)!);

  const placedOn = new Map<string, number[]>(queue.map((q) => [q.skill.id, []]));
  const rounds = Math.max(0, ...queue.map((q) => q.sessions));
  for (let round = 0; round < rounds; round++) {
    for (const { skill, minutes, sessions } of queue) {
      if (round >= sessions) continue;
      const heavy = skill.routine!.heavy === true;
      const mine = placedOn.get(skill.id)!;
      const item: PlanItem = { skillId: skill.id, minutes, heavy };
      let best = -1;
      let bestScore = -Infinity;
      for (let i = 0; i < 7; i++) {
        if (rest.has(i) || mine.includes(i)) continue;
        if (days[i].minutes + minutes > limit) continue;
        if (heavy && (hasHeavy(i - 1) || hasHeavy(i + 1))) continue;
        const gap = mine.length ? Math.min(...mine.map((p) => Math.abs(p - i))) : 7;
        const score = gap * 100000 - days[i].minutes * 10 - i;
        if (score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      if (best < 0) {
        unplaced.push(item);
        continue;
      }
      days[best].items.push(item);
      days[best].minutes += minutes;
      mine.push(best);
    }
  }
  for (const d of days) d.items.sort((a, b) => order.get(a.skillId)! - order.get(b.skillId)!);
  return { days, unplaced };
}

export function trainedPlanDays(plan: WeekPlan, practiceDays: DayKey[]): DayKey[] {
  const trained = new Set(practiceDays);
  return plan.days.filter((d) => d.items.length > 0 && trained.has(d.date)).map((d) => d.date);
}

const dayMinutesKey = "skill-tree:plan-day-minutes";

export function loadDayMinutes(): number {
  try {
    const raw = localStorage.getItem(dayMinutesKey);
    return raw === null ? DEFAULT_DAY_MINUTES : cleanDayMinutes(Number(raw));
  } catch {
    return DEFAULT_DAY_MINUTES;
  }
}

export function saveDayMinutes(minutes: number): void {
  try {
    localStorage.setItem(dayMinutesKey, String(cleanDayMinutes(minutes)));
  } catch {
    // Storage can be blocked. The limit then only lasts for this visit.
  }
}

export function cleanRestDays(days: unknown): number[] {
  const list = Array.isArray(days) ? days : [];
  const clean = [...new Set(list.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  if (clean.length === 0) return [...DEFAULT_REST_DAYS];
  return clean.slice(0, 6);
}

const restDaysKey = "skill-tree:plan-rest-days";

export function loadRestDays(): number[] {
  try {
    const raw = localStorage.getItem(restDaysKey);
    return raw === null ? [...DEFAULT_REST_DAYS] : cleanRestDays(JSON.parse(raw));
  } catch {
    return [...DEFAULT_REST_DAYS];
  }
}

export function saveRestDays(days: number[]): void {
  try {
    localStorage.setItem(restDaysKey, JSON.stringify(cleanRestDays(days)));
  } catch {
    // Storage can be blocked. The choice then only lasts for this visit.
  }
}
