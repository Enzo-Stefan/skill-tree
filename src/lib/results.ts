import type { Skill, Tree } from "../types";
import { mergeCounted, replayCounted } from "./counted";

export interface TestResult {
  skillId: string;
  date: string;
  value: number;
}

export type Better = "lower" | "higher";

export const MAX_VALUE = 100_000;
export const MAX_RESULTS = 3000;

export function resultDirection(tree: Tree, skill: Skill): Better | null {
  const levels = tree.playerLevels ?? [];
  const values = skill.targets?.values;
  if (!values || levels.length < 2) return null;
  const first = values[levels[0].id];
  const second = values[levels[1].id];
  if (!Number.isFinite(first) || !Number.isFinite(second) || first === second) return null;
  return second < first ? "lower" : "higher";
}

function isRealDay(d: unknown): d is string {
  if (typeof d !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return false;
  const [y, mo, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, day));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === day;
}

export function cleanResults(tree: Tree, raw: unknown): TestResult[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set(tree.skills.filter((s) => resultDirection(tree, s) !== null).map((s) => s.id));
  const ok = raw.filter(
    (r): r is TestResult =>
      typeof r === "object" &&
      r !== null &&
      allowed.has(r.skillId) &&
      isRealDay(r.date) &&
      typeof r.value === "number" &&
      Number.isFinite(r.value) &&
      r.value > 0 &&
      r.value <= MAX_VALUE,
  );
  return ok
    .map((r) => ({ skillId: r.skillId, date: r.date, value: r.value }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-MAX_RESULTS);
}

export function addResult(tree: Tree, results: TestResult[], result: TestResult): TestResult[] {
  return cleanResults(tree, [...results, result]);
}

export function removeResult(results: TestResult[], result: TestResult): TestResult[] {
  for (let i = results.length - 1; i >= 0; i--) {
    const r = results[i];
    if (r.skillId === result.skillId && r.date === result.date && r.value === result.value) {
      return [...results.slice(0, i), ...results.slice(i + 1)];
    }
  }
  return results;
}

export function resultHistory(results: TestResult[], skillId: string): TestResult[] {
  return results.filter((r) => r.skillId === skillId);
}

const beats = (better: Better, a: number, b: number) => (better === "lower" ? a < b : a > b);

export function bestResult(tree: Tree, results: TestResult[], skillId: string): TestResult | null {
  const skill = tree.skills.find((s) => s.id === skillId);
  const better = skill ? resultDirection(tree, skill) : null;
  if (!better) return null;
  let best: TestResult | null = null;
  for (const r of resultHistory(results, skillId)) if (!best || beats(better, r.value, best.value)) best = r;
  return best;
}

export function bestProgression(tree: Tree, results: TestResult[], skillId: string): TestResult[] {
  const skill = tree.skills.find((s) => s.id === skillId);
  const better = skill ? resultDirection(tree, skill) : null;
  if (!better) return [];
  const out: TestResult[] = [];
  for (const r of resultHistory(results, skillId)) if (out.length === 0 || beats(better, r.value, out[out.length - 1].value)) out.push(r);
  return out;
}

export function isNewBestResult(tree: Tree, results: TestResult[], result: TestResult): boolean {
  const best = bestResult(tree, results, result.skillId);
  const skill = tree.skills.find((s) => s.id === result.skillId);
  const better = skill ? resultDirection(tree, skill) : null;
  if (!better) return false;
  return best === null || beats(better, result.value, best.value);
}

const resultsKey = (treeId: string) => `skill-tree:${treeId}:results`;

export function loadResults(tree: Tree): TestResult[] {
  try {
    return cleanResults(tree, JSON.parse(localStorage.getItem(resultsKey(tree.id)) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveResults(treeId: string, results: TestResult[]): void {
  try {
    localStorage.setItem(resultsKey(treeId), JSON.stringify(results));
  } catch {
    // Storage can be blocked. The results then only last for this visit.
  }
}

const resultKey = (r: TestResult) => `${r.skillId}|${r.date}|${r.value}`;

export function mergeResults(tree: Tree, a: TestResult[], b: TestResult[]): TestResult[] {
  return cleanResults(tree, mergeCounted(a, b, resultKey));
}

export function replayResults(tree: Tree, onto: TestResult[], from: TestResult[], to: TestResult[]): TestResult[] {
  return cleanResults(tree, replayCounted(onto, from, to, resultKey));
}

export function resultKeys(results: TestResult[]): string[] {
  return results.map(resultKey).sort();
}
