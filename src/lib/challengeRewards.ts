import type { Season } from "../data/seasons";
import { SEASONS } from "../data/seasons";
import { CHALLENGES, type Challenge } from "../data/challenges";
import { challengeAwardKey, challengeDone, dailyChallenge, dailyPool, weeklyChallenge, type ChallengeContext } from "./challenges";
import type { SessionEntry } from "./sessions";
import { activeSeason, seasonAwardKey, seasonChallengeDone } from "./seasons";
import { amountFor, award, type XpEvent } from "./xp";
import { theoryDaysFromLedger } from "./theory";

/**
 * The days skills were passed on, from the day markers written when each pass happened (passDayKey). A pass made before
 * these markers existed has none, so it never counts toward a pass goal: only passes from now on do. Un-ticking a skill
 * switches its marker off.
 */
export function passDaysFromLedger(events: XpEvent[]): string[] {
  const days: string[] = [];
  for (const e of events) {
    const m = e.active ? /^passday:.+:(\d{4}-\d{2}-\d{2})$/.exec(e.key) : null;
    if (m) days.push(m[1]!);
  }
  return days;
}

export interface ChallengeInput {
  practiceDays: string[];
  sessions: SessionEntry[];
  today: string;
  treeId?: string;
}

export function applyChallengeRewards(events: XpEvent[], input: ChallengeInput, now: string, seasons: Season[] = SEASONS): XpEvent[] {
  const ctx: ChallengeContext = { practiceDays: input.practiceDays, sessions: input.sessions, passDays: passDaysFromLedger(events), theoryDays: theoryDaysFromLedger(events) };
  let next = events;
  const grant = (challenge: Challenge) => {
    if (!challengeDone(challenge, input.today, ctx)) return;
    const key = challengeAwardKey(challenge, input.today);
    next = award(next, key, amountFor(key, challenge.period === "weekly"), now);
  };
  // At most one daily per day: if any daily already paid today (say the rotation changed after an update, or another
  // device ran a different version), today's daily pays nothing more.
  const dailyPaid = CHALLENGES.some((c) => c.period === "daily" && events.some((e) => e.active && e.key === challengeAwardKey(c, input.today)));
  if (!dailyPaid) grant(dailyChallenge(input.today, dailyPool(input.treeId, input.today)));
  grant(weeklyChallenge(input.today));
  const season = activeSeason(input.today, seasons);
  if (season) {
    for (const challenge of season.challenges) {
      if (!seasonChallengeDone(season, challenge, ctx)) continue;
      const key = seasonAwardKey(season, challenge);
      next = award(next, key, amountFor(key), now);
    }
  }
  return next;
}

export function applyMissionRewards(events: XpEvent[], missionKeys: string[], now: string): XpEvent[] {
  let next = events;
  for (const key of missionKeys) next = award(next, key, amountFor(key), now);
  return next;
}
