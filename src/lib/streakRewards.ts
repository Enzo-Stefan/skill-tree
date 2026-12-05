import { XP_AMOUNTS } from "../data/xp";
import { amountFor, award, streakKey, type XpEvent } from "./xp";

export function milestones(): number[] {
  return Object.keys(XP_AMOUNTS.streak).map(Number).sort((a, b) => a - b);
}

export function reachedMilestones(streakWeeks: number): number[] {
  return milestones().filter((m) => streakWeeks >= m);
}

export function applyStreakRewards(events: XpEvent[], streakWeeks: number, since: string | null, now: string): XpEvent[] {
  let next = events;
  for (const weeks of reachedMilestones(streakWeeks)) {
    const key = streakKey(weeks, since);
    next = award(next, key, amountFor(key), now);
  }
  return next;
}
