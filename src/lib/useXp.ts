import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Tree } from "../types";
import { loadSupabase } from "../auth/client";
import type { SyncStatus } from "./useCloudSync";
import { mergeEvents, recordPassDayEvents, resetLedger, totalXp, xpLevel, type XpEvent, type XpLevel } from "./xp";
import { dayKey } from "./streak";
import { belongsToAnother, getOwner, setOwner } from "./localOwner";
import { loadKept, releaseKeptLedger } from "./kept";
import { applyStreakRewards } from "./streakRewards";
import { recordPass, recordRetest, tiersOf, type RetestResult } from "./mastery";
import type { MasteryTier } from "./xp";
import { applyChallengeRewards, applyMissionRewards } from "./challengeRewards";
import type { SessionEntry } from "./sessions";
import { applyPlay } from "./theory";
import type { TheoryTier } from "../data/theory";
import { applyAchievements, earnedAchievements, earnedInLedger } from "./achievements";
import { fetchXp, loadXp, pushXp, reconcile, saveXp, sameEvents } from "./xpSync";

export interface XpState {
  events: XpEvent[];
  total: number;
  level: XpLevel;
  reset: () => void;
  recordPassDay: (skillId: string, day: string) => void;
  mastery: Record<string, MasteryTier>;
  recordPass: (skillId: string, step: number) => void;
  retest: (skillId: string, step: number) => RetestResult;
  earned: string[];
  recordPlay: (day: string, tier: TheoryTier) => void;
}

export interface XpExtra {
  streakWeeks: number;
  streakSince?: string | null;
  levelIndex: number;
  results: number;
  sessions?: SessionEntry[];
  today?: string;
  missionKeys?: string[];
}

function follow(tree: Tree, current: XpEvent[], done: Set<string>, practiceDays: string[], extra: XpExtra, now: string): XpEvent[] {
  const synced = reconcile(tree, current, done, practiceDays, now);
  const withTrophies = applyAchievements(synced, earnedAchievements({ tree, done, practiceDays, ...extra }), now);
  const withStreak = applyStreakRewards(withTrophies, extra.streakWeeks, extra.streakSince ?? null, now);
  const withMissions = applyMissionRewards(withStreak, extra.missionKeys ?? [], now);
  return extra.today ? applyChallengeRewards(withMissions, { practiceDays, sessions: extra.sessions ?? [], today: extra.today, treeId: tree.id }, now) : withMissions;
}

export function useXp(tree: Tree, userId: string | null, status: SyncStatus, done: Set<string>, practiceDays: string[], extra: XpExtra = { streakWeeks: 0, levelIndex: -1, results: 0 }): XpState {
  const [events, setEvents] = useState<XpEvent[]>(() => loadXp(tree.id));
  // Whose ledger was loaded into memory. Another tab can change the stored owner while this one still holds it.
  const [openedFor] = useState(() => getOwner(tree.id, "xp"));
  const holds = useRef(openedFor);
  const accountReady = useRef<string | null>(null);
  const { streakWeeks, streakSince = null, levelIndex, results, sessions, today, missionKeys } = extra;
  const latest = useRef({ events, status, done, practiceDays, extra });
  latest.current = { events, status, done, practiceDays, extra };


  useEffect(() => {
    if (status === "loading") return;
    setEvents((current) => follow(tree, current, done, practiceDays, { streakWeeks, streakSince, levelIndex, results, sessions, today, missionKeys }, new Date().toISOString()));
  }, [tree, status, done, practiceDays, streakWeeks, streakSince, levelIndex, results, sessions, today, missionKeys]);

  useEffect(() => saveXp(tree.id, events), [tree.id, events]);

  useEffect(() => {
    if (!userId || status !== "ready") {
      accountReady.current = null;
      return;
    }
    let active = true;
    // Another player's ledger is put down before the request, so a failed one cannot leave this player adding
    // to it. keepFor() set the other player's copy aside when the progress switched.
    const stored = belongsToAnother(tree.id, "xp", userId);
    const foreign = stored || (holds.current !== null && holds.current !== userId);
    if (foreign) {
      const fresh = stored ? [] : loadXp(tree.id);
      setOwner(tree.id, "xp", userId);
      holds.current = userId;
      saveXp(tree.id, fresh);
      latest.current.events = fresh;
      setEvents(fresh);
    }
    loadSupabase()
      .then(async (client) => {
        if (!client || !active) return;
        const local = mergeEvents(loadKept(tree.id, userId)?.xp, latest.current.events);
        const merged = mergeEvents(await fetchXp(client, tree.id), local);
        const now = follow(tree, merged, latest.current.done, latest.current.practiceDays, latest.current.extra, new Date().toISOString());
        if (!active) return;
        accountReady.current = userId;
        setOwner(tree.id, "xp", userId);
        holds.current = userId;
        if (foreign) setEvents((current) => mergeEvents(current, now));
        else {
          const next = mergeEvents(now, latest.current.events);
          setEvents((current) => (sameEvents(current, next) ? current : mergeEvents(current, next)));
        }
        await pushXp(client, tree.id, now);
        releaseKeptLedger(tree.id, userId, "xp");
      })
      .catch((e: unknown) => {
        console.warn("XP sync failed", e);
        // Show the new player's own XP from their progress, as far as it can be worked out here.
        if (active && foreign) setEvents((current) => follow(tree, current, latest.current.done, latest.current.practiceDays, latest.current.extra, new Date().toISOString()));
      });
    return () => {
      active = false;
    };
  }, [tree, userId, status]);

  useEffect(() => {
    if (!userId || status !== "ready" || accountReady.current !== userId) return;
    const timer = window.setTimeout(() => {
      loadSupabase()
        .then((client) => (client ? pushXp(client, tree.id, latest.current.events) : undefined))
        .catch((e: unknown) => console.warn("XP save failed", e));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [tree, userId, status, events]);

  const reset = useCallback(() => {
    const now = new Date();
    setEvents((current) => resetLedger(current, dayKey(now), now.toISOString()));
  }, []);

  const recordPassDay = useCallback((skillId: string, day: string) => {
    setEvents((current) => recordPassDayEvents(current, skillId, day, new Date().toISOString()));
  }, []);

  const recordPassNow = useCallback((skillId: string, step: number) => {
    setEvents((current) => recordPass(current, skillId, step, new Date().toISOString()));
  }, []);

  const recordPlay = useCallback((day: string, tier: TheoryTier) => {
    const now = new Date().toISOString();
    setEvents((current) => {
      const played = applyPlay(current, day, tier, now);
      const { status, done, practiceDays, extra } = latest.current;
      return status === "loading" ? played : follow(tree, played, done, practiceDays, extra, now);
    });
  }, [tree]);

  const retest = useCallback((skillId: string, step: number): RetestResult => {
    const now = new Date().toISOString();
    const outcome = recordRetest(latest.current.events, skillId, step, now);
    if (outcome.events !== latest.current.events) setEvents((current) => recordRetest(current, skillId, step, now).events);
    return outcome.result;
  }, []);

  return useMemo(() => {
    const total = totalXp(events);
    return { events, total, level: xpLevel(total), earned: earnedInLedger(events), reset, recordPassDay, mastery: tiersOf(events), recordPass: recordPassNow, retest, recordPlay };
  }, [events, reset, recordPassDay, recordPassNow, retest, recordPlay]);
}
