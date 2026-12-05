import type { Tree } from "../types";
import { nextRung, type Rung } from "./progress";

export const PRACTICE_DAYS_PER_WEEK = 3;
export const STREAK_WEEKS = 4;
export const RECENT_WEEKS = 8;

export type DayKey = string;
export type WeekKey = string;

export interface StreakState {
  since: WeekKey | null;
  askedWeek: WeekKey | null;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function dayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parse(key: DayKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function weekOf(day: DayKey): WeekKey {
  const date = parse(day);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return dayKey(date);
}

export function addTrainingDay(days: DayKey[], day: DayKey): DayKey[] {
  return days.includes(day) ? days : [...days, day].sort();
}

export function daysThisWeek(days: DayKey[], today: DayKey): number {
  const week = weekOf(today);
  return new Set(days.filter((d) => weekOf(d) === week)).size;
}

export function oldestCountingWeek(today: DayKey): WeekKey {
  const date = parse(weekOf(today));
  date.setDate(date.getDate() - 7 * (RECENT_WEEKS - 1));
  return dayKey(date);
}

export function streakWeeks(days: DayKey[], since: WeekKey | null, today: DayKey): number {
  const oldest = oldestCountingWeek(today);
  const perWeek = new Map<WeekKey, Set<DayKey>>();
  for (const d of days) {
    const week = weekOf(d);
    perWeek.set(week, (perWeek.get(week) ?? new Set()).add(d));
  }
  let streak = 0;
  for (const [week, trained] of perWeek) {
    if (trained.size >= PRACTICE_DAYS_PER_WEEK && week >= oldest && (since === null || week > since)) streak++;
  }
  return streak;
}

export function weekCanCount(since: WeekKey | null, today: DayKey): boolean {
  return since === null || weekOf(today) > since;
}

export function weekNudge(days: DayKey[], since: WeekKey | null, today: DayKey): number | null {
  const weekday = parse(today).getDay();
  if (weekday !== 5 && weekday !== 6) return null;
  if (!weekCanCount(since, today)) return null;
  const left = PRACTICE_DAYS_PER_WEEK - daysThisWeek(days, today);
  if (left <= 0) return null;
  const daysToSunday = 7 - ((weekday + 6) % 7);
  const open = daysToSunday - (days.includes(today) ? 1 : 0);
  return left <= open ? left : null;
}

export function levelUpDue(
  tree: Tree,
  rung: Rung | null,
  days: DayKey[],
  today: DayKey,
  state: StreakState,
): Rung | null {
  const next = nextRung(tree, rung);
  if (!next) return null;
  if (state.askedWeek === weekOf(today)) return null;
  return streakWeeks(days, state.since, today) >= STREAK_WEEKS ? next : null;
}

export function canPickLevel(tree: Tree, currentId: string | null, targetId: string): boolean {
  const levels = tree.playerLevels ?? [];
  const current = levels.findIndex((l) => l.id === currentId);
  if (current < 0) return true;
  return levels.findIndex((l) => l.id === targetId) <= current;
}

const daysKey = (treeId: string) => `skill-tree:${treeId}:practice-days`;
const stateKey = (treeId: string) => `skill-tree:${treeId}:streak-state`;

export function loadPracticeDays(treeId: string): DayKey[] {
  try {
    const raw = JSON.parse(localStorage.getItem(daysKey(treeId)) ?? "[]");
    return Array.isArray(raw) ? raw.filter((d): d is DayKey => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
  } catch {
    return [];
  }
}

export function savePracticeDays(treeId: string, days: DayKey[]): void {
  try {
    localStorage.setItem(daysKey(treeId), JSON.stringify([...new Set(days)].sort()));
  } catch {
    // Storage can be blocked. Check-ins then only last for this visit.
  }
}

function weekOrNull(value: unknown): WeekKey | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? value : null;
}

export function loadStreakState(treeId: string): StreakState {
  try {
    const raw = JSON.parse(localStorage.getItem(stateKey(treeId)) ?? "{}");
    return { since: weekOrNull(raw?.since), askedWeek: weekOrNull(raw?.askedWeek) };
  } catch {
    return { since: null, askedWeek: null };
  }
}

export function saveStreakState(treeId: string, state: StreakState): void {
  try {
    localStorage.setItem(stateKey(treeId), JSON.stringify(state));
  } catch {
    // Storage can be blocked. The state then only lasts for this visit.
  }
}

export function needsPlacementTest(tree: Tree, currentId: string | null, targetId: string): boolean {
  const levels = tree.playerLevels ?? [];
  if (levels.some((l) => l.id === currentId)) return false;
  return levels.findIndex((l) => l.id === targetId) > 0 && tree.skills.some((s) => s.targets);
}
