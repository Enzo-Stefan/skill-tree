import { useMemo } from "react";
import type { Tree } from "../types";
import type { PlanState } from "../components/usePlan";
import type { Sessions } from "../components/useSessions";
import type { Results } from "../components/useResults";
import { passDaysFromLedger } from "./challengeRewards";
import { masteryOf } from "./mastery";
import { completedMissionKeys } from "./missions";
import { withOwnXp } from "./ownAchievements";
import { streakWeeks, type StreakState } from "./streak";
import { theoryDaysFromLedger } from "./theory";
import { useOwnAchievements } from "./useOwnAchievements";
import { useRatings } from "./useRatings";
import { useXp } from "./useXp";

interface Options {
  tree: Tree;
  accountId: string | null;
  cloudStatus: Parameters<typeof useXp>[2];
  done: Set<string>;
  practiceDays: string[];
  streakState: StreakState;
  sessions: Sessions;
  results: Results;
  planState: PlanState;
  playerLevelId: string | null;
  playerStep: number;
  today: string;
}

export function useLedger({ tree, accountId, cloudStatus, done, practiceDays, streakState, sessions, results, planState, playerLevelId, playerStep, today }: Options) {
  const streak = streakWeeks(practiceDays, streakState.since, today);
  const missionKeys = useMemo(() => completedMissionKeys(tree, planState.plan, planState.ticks, today), [tree, planState.plan, planState.ticks, today]);
  const xp = useXp(tree, accountId, cloudStatus, done, practiceDays, {
    streakWeeks: streak,
    streakSince: streakState.since,
    sessions: sessions.sessions,
    today,
    missionKeys,
    levelIndex: (tree.playerLevels ?? []).findIndex((l) => l.id === playerLevelId),
    results: results.results.length,
  });
  const own = useOwnAchievements(tree.id, accountId, cloudStatus);
  const shownXp = useMemo(() => withOwnXp(xp, own.items), [xp, own.items]);
  const { ratings, history: ratingHistory } = useRatings(tree, accountId, cloudStatus, done, playerLevelId, playerStep, today, xp.mastery);
  const mastery = useMemo(() => masteryOf(xp.events), [xp.events]);
  const tiers = useMemo(() => new Map(Object.entries(xp.mastery)), [xp.mastery]);
  const passDays = useMemo(() => passDaysFromLedger(xp.events), [xp.events]);
  const theoryDays = useMemo(() => theoryDaysFromLedger(xp.events), [xp.events]);
  return { streak, xp, own, shownXp, ratings, ratingHistory, mastery, tiers, passDays, theoryDays };
}
