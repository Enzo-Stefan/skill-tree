import type { Tree } from "../types";
import { mergeCounted, replayCounted } from "./counted";
import { formatNumber } from "./progress";

export interface LiftEntry {
  skillId: string;
  date: string;
  kg: number;
}

export const MAX_KG = 500;
export const MAX_ENTRIES = 3000;

function isRealDay(d: unknown): d is string {
  if (typeof d !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return false;
  const [y, mo, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, day));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === day;
}

export function parseKg(input: string): number | null {
  const text = input.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const kg = Math.round(Number(text) * 4) / 4;
  return kg >= 0 && kg <= MAX_KG ? kg : null;
}

export function cleanLiftLog(tree: Tree, raw: unknown): LiftEntry[] {
  if (!Array.isArray(raw)) return [];
  const lifts = new Set(tree.skills.filter((s) => s.logWeight).map((s) => s.id));
  const ok = raw.filter(
    (e): e is LiftEntry =>
      typeof e === "object" &&
      e !== null &&
      lifts.has(e.skillId) &&
      isRealDay(e.date) &&
      typeof e.kg === "number" &&
      Number.isFinite(e.kg) &&
      e.kg >= 0 &&
      e.kg <= MAX_KG,
  );
  return ok.map((e) => ({ skillId: e.skillId, date: e.date, kg: e.kg })).sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_ENTRIES);
}

export function addLiftEntry(tree: Tree, log: LiftEntry[], entry: LiftEntry): LiftEntry[] {
  return cleanLiftLog(tree, [...log, entry]);
}

export function removeLiftEntry(log: LiftEntry[], entry: LiftEntry): LiftEntry[] {
  for (let i = log.length - 1; i >= 0; i--) {
    const e = log[i];
    if (e.skillId === entry.skillId && e.date === entry.date && e.kg === entry.kg) {
      return [...log.slice(0, i), ...log.slice(i + 1)];
    }
  }
  return log;
}

export function liftHistory(log: LiftEntry[], skillId: string): LiftEntry[] {
  return log.filter((e) => e.skillId === skillId);
}

export function personalBest(log: LiftEntry[], skillId: string): LiftEntry | null {
  let best: LiftEntry | null = null;
  for (const e of liftHistory(log, skillId)) if (!best || e.kg > best.kg) best = e;
  return best;
}

export function bestProgression(log: LiftEntry[], skillId: string): LiftEntry[] {
  const out: LiftEntry[] = [];
  for (const e of liftHistory(log, skillId)) if (out.length === 0 || e.kg > out[out.length - 1].kg) out.push(e);
  return out;
}

export function isNewBest(log: LiftEntry[], entry: LiftEntry): boolean {
  const best = personalBest(log, entry.skillId);
  return best === null || entry.kg > best.kg;
}

export function formatKg(kg: number, locale = "en"): string {
  return `${formatNumber(kg, locale)} kg`;
}

const logKey = (treeId: string) => `skill-tree:${treeId}:lift-log`;

export function loadLiftLog(tree: Tree): LiftEntry[] {
  try {
    return cleanLiftLog(tree, JSON.parse(localStorage.getItem(logKey(tree.id)) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveLiftLog(treeId: string, log: LiftEntry[]): void {
  try {
    localStorage.setItem(logKey(treeId), JSON.stringify(log));
  } catch {
    // Storage can be blocked. The log then only lasts for this visit.
  }
}

const entryKey = (e: LiftEntry) => `${e.skillId}|${e.date}|${e.kg}`;

export function mergeLiftLogs(tree: Tree, a: LiftEntry[], b: LiftEntry[]): LiftEntry[] {
  return cleanLiftLog(tree, mergeCounted(a, b, entryKey));
}

export function replayLiftLog(tree: Tree, onto: LiftEntry[], from: LiftEntry[], to: LiftEntry[]): LiftEntry[] {
  return cleanLiftLog(tree, replayCounted(onto, from, to, entryKey));
}
