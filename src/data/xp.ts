// How much XP each kind of event is worth, and the steps of the XP level. Tuning the game is a change to
// this file only. An award stores the amount it was given (src/lib/xp.ts), so changing a number here
// never changes what players already earned.

export const XP_AMOUNTS = {
  skill: 100,
  session: 40,
  mission: 60,
  challengeDaily: 30,
  challengeWeekly: 100,
  mastery: { bronze: 50, silver: 100, gold: 150 },
  /**
   * A bonus at a streak milestone, by the number of weeks. The streak only counts the last RECENT_WEEKS (8) weeks
   * (src/lib/streak.ts), so 8 is the longest milestone that can be reached; a later one needs that window to grow.
   */
  streak: { 4: 200, 8: 400 } as Record<number, number>,
  challengeSeason: 250,
  achievement: 0,
  theory: { best: 30, creative: 20, good: 12, miss: 5 },
} as const;

export const THEORY_XP_BEFORE_RETUNE = { best: 20, creative: 30, good: 12, miss: 5 } as const;

export const THEORY_CAP = Math.max(...Object.values(XP_AMOUNTS.theory));

export const XP_LEVEL_STEP = 100;
