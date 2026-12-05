import type { Tree } from "../types";



export interface SessionEntry {
  date: string;
  skillId: string;
}

export const MAX_SESSION_ENTRIES = 5000;

const pairKey = (e: SessionEntry) => `${e.date}|${e.skillId}`;

function isRealDay(d: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return false;
  const [y, mo, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, day));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === day;
}

export function cleanSessions(tree: Tree, raw: unknown): SessionEntry[] {
  if (!Array.isArray(raw)) return [];
  const order = new Map(tree.skills.map((s, i) => [s.id, i]));
  const seen = new Set<string>();
  const out: SessionEntry[] = [];
  for (const e of raw) {
    if (typeof e !== "object" || e === null) continue;
    const { date, skillId } = e as Partial<SessionEntry>;
    if (typeof date !== "string" || !isRealDay(date) || typeof skillId !== "string" || !order.has(skillId)) continue;
    const key = pairKey({ date, skillId });
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ date, skillId });
  }
  out.sort((a, b) => a.date.localeCompare(b.date) || order.get(a.skillId)! - order.get(b.skillId)!);
  return out.slice(-MAX_SESSION_ENTRIES);
}

export function skillsOn(sessions: SessionEntry[], date: string): string[] {
  return sessions.filter((e) => e.date === date).map((e) => e.skillId);
}

export function setSkillsOn(tree: Tree, sessions: SessionEntry[], date: string, skillIds: string[]): SessionEntry[] {
  const others = sessions.filter((e) => e.date !== date);
  return cleanSessions(tree, [...others, ...skillIds.map((skillId) => ({ date, skillId }))]);
}

export function skillHistory(sessions: SessionEntry[], skillId: string): { days: number; last: string | null } {
  const dates = sessions.filter((e) => e.skillId === skillId).map((e) => e.date);
  return { days: dates.length, last: dates.length ? dates.reduce((a, b) => (b > a ? b : a)) : null };
}

export function mergeSessions(tree: Tree, a: SessionEntry[], b: SessionEntry[]): SessionEntry[] {
  return cleanSessions(tree, [...a, ...b]);
}

export function replaySessions(tree: Tree, onto: SessionEntry[], from: SessionEntry[], to: SessionEntry[]): SessionEntry[] {
  const before = new Set(from.map(pairKey));
  const after = new Set(to.map(pairKey));
  const out = new Map(onto.map((e) => [pairKey(e), e]));
  for (const e of to) if (!before.has(pairKey(e))) out.set(pairKey(e), e);
  for (const e of from) if (!after.has(pairKey(e))) out.delete(pairKey(e));
  return cleanSessions(tree, [...out.values()]);
}

export function sessionKeys(sessions: SessionEntry[]): string[] {
  return sessions.map(pairKey).sort();
}

const sessionsKey = (treeId: string) => `skill-tree:${treeId}:sessions`;

export function loadSessions(tree: Tree): SessionEntry[] {
  try {
    return cleanSessions(tree, JSON.parse(localStorage.getItem(sessionsKey(tree.id)) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveSessions(treeId: string, sessions: SessionEntry[]): void {
  try {
    localStorage.setItem(sessionsKey(treeId), JSON.stringify(sessions));
  } catch {
    // Storage can be blocked. The sessions then only last for this visit.
  }
}
