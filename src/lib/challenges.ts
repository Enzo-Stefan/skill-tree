import { CHALLENGES, type Challenge } from "../data/challenges";
import type { SessionEntry } from "./sessions";
import { weekOf, type DayKey, type WeekKey } from "./streak";
import { challengeKey } from "./xp";
import { THEORY_TREE } from "../data/theory";

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dayNumber(day: DayKey): number {
  const [y, m, d] = day.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

function shuffled(pool: Challenge[], kind: string, round: number): Challenge[] {
  const rand = random(hash(`${kind}:${round}`));
  const order = [...pool];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

function pick(pool: Challenge[], kind: string, n: number): Challenge {
  const size = pool.length;
  if (size < 3) return pool[((n % size) + size) % size]!;
  const round = Math.floor(n / size);
  const position = ((n % size) + size) % size;
  const order = shuffled(pool, kind, round);
  const previousLast = shuffled(pool, kind, round - 1)[size - 1]!;
  if (order[0] === previousLast) [order[0], order[1]] = [order[1]!, order[0]!];
  return order[position]!;
}

const daily = CHALLENGES.filter((c) => c.period === "daily");
export const dailyPool = (treeId?: string): Challenge[] => daily.filter((c) => c.goal.kind !== "theoryDay" || treeId === THEORY_TREE);
const weekly = CHALLENGES.filter((c) => c.period === "weekly");

export function dailyChallenge(day: DayKey, pool: Challenge[] = dailyPool()): Challenge {
  return pick(pool, "daily", dayNumber(day));
}

export function weeklyChallenge(day: DayKey, pool: Challenge[] = weekly): Challenge {
  return pick(pool, "weekly", Math.floor((dayNumber(weekOf(day)) - 4) / 7));
}

export function periodOf(challenge: Challenge, day: DayKey): DayKey | WeekKey {
  return challenge.period === "weekly" ? weekOf(day) : day;
}

export function challengeAwardKey(challenge: Challenge, day: DayKey): string {
  return challengeKey(challenge.id, periodOf(challenge, day));
}

export interface ChallengeContext {
  practiceDays: DayKey[];
  sessions: SessionEntry[];
  passDays: DayKey[];
  theoryDays?: DayKey[];
}

const inPeriod = (challenge: Challenge, day: DayKey) => (d: DayKey) => (challenge.period === "weekly" ? weekOf(d) === weekOf(day) : d === day);

export function challengeProgress(challenge: Challenge, day: DayKey, ctx: ChallengeContext): { have: number; need: number } {
  const inside = inPeriod(challenge, day);
  const g = challenge.goal;
  switch (g.kind) {
    case "trainDay":
      return { have: ctx.practiceDays.some(inside) ? 1 : 0, need: 1 };
    case "trainDays":
      return { have: new Set(ctx.practiceDays.filter(inside)).size, need: g.count };
    case "passSkills":
      return { have: ctx.passDays.filter(inside).length, need: g.count };
    case "differentSkills":
      return { have: new Set(ctx.sessions.filter((e) => inside(e.date)).map((e) => e.skillId)).size, need: g.count };
    case "theoryDay":
      return { have: (ctx.theoryDays ?? []).some(inside) ? 1 : 0, need: 1 };
  }
}

export function challengeDone(challenge: Challenge, day: DayKey, ctx: ChallengeContext): boolean {
  const { have, need } = challengeProgress(challenge, day, ctx);
  return have >= need;
}
