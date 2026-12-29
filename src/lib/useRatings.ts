import { useEffect, useMemo, useRef, useState } from "react";
import type { Tree } from "../types";
import { loadSupabase } from "../auth/client";
import type { SyncStatus } from "./useCloudSync";
import { belongsToAnother, getOwner, setOwner } from "./localOwner";
import { loadKept, releaseKeptLedger } from "./kept";
import { computeRatings, levelStepOf, type Mastery, type Ratings } from "./ratings";
import { fetchSnapshots, loadSnapshots, mergeSnapshots, pushSnapshots, recordWeek, sameSnapshots, saveSnapshots, type RatingSnapshot } from "./ratingHistory";

export interface RatingsState {
  ratings: Ratings;
  history: RatingSnapshot[];
}

export function useRatings(
  tree: Tree,
  userId: string | null,
  status: SyncStatus,
  done: Set<string>,
  levelId: string | null,
  step: number,
  today: string,
  mastery?: Record<string, Mastery>,
): RatingsState {
  const ratings = useMemo(() => computeRatings({ tree, done, levelStep: levelStepOf(tree, levelId, step), mastery }), [tree, done, levelId, step, mastery]);
  const [history, setHistory] = useState<RatingSnapshot[]>(() => loadSnapshots(tree.id));
  // Whose ledger was loaded into memory. Another tab can change the stored owner while this one still holds it.
  const [openedFor] = useState(() => getOwner(tree.id, "ratings"));
  const holds = useRef(openedFor);
  const accountReady = useRef<string | null>(null);
  const latest = useRef({ history, ratings, today });
  latest.current = { history, ratings, today };

  useEffect(() => {
    if (status === "loading") return;
    setHistory((current) => recordWeek(current, today, ratings, new Date().toISOString()));
  }, [status, today, ratings]);

  useEffect(() => saveSnapshots(tree.id, history), [tree.id, history]);

  useEffect(() => {
    if (!userId || status !== "ready") {
      accountReady.current = null;
      return;
    }
    let active = true;
    // As for XP: another player's history is put down before the request, not after it.
    const stored = belongsToAnother(tree.id, "ratings", userId);
    if (stored || (holds.current !== null && holds.current !== userId)) {
      const { ratings: now, today: day } = latest.current;
      const fresh = recordWeek(stored ? [] : loadSnapshots(tree.id), day, now, new Date().toISOString());
      setOwner(tree.id, "ratings", userId);
      holds.current = userId;
      saveSnapshots(tree.id, fresh);
      latest.current.history = fresh;
      setHistory(fresh);
    }
    loadSupabase()
      .then(async (client) => {
        if (!client || !active) return;
        const { history: mine, ratings: now, today: day } = latest.current;
        const local = mergeSnapshots(loadKept(tree.id, userId)?.ratings, mine);
        const merged = recordWeek(mergeSnapshots(await fetchSnapshots(client, tree.id), local), day, now, new Date().toISOString());
        if (!active) return;
        accountReady.current = userId;
        setOwner(tree.id, "ratings", userId);
        holds.current = userId;
        setHistory((current) => (sameSnapshots(current, merged) ? current : mergeSnapshots(current, merged)));
        await pushSnapshots(client, tree.id, merged);
        releaseKeptLedger(tree.id, userId, "ratings");
      })
      .catch((e: unknown) => console.warn("Rating history sync failed", e));
    return () => {
      active = false;
    };
  }, [tree, userId, status]);

  useEffect(() => {
    if (!userId || status !== "ready" || accountReady.current !== userId) return;
    const timer = window.setTimeout(() => {
      loadSupabase()
        .then((client) => (client ? pushSnapshots(client, tree.id, latest.current.history) : undefined))
        .catch((e: unknown) => console.warn("Rating history save failed", e));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [tree, userId, status, history]);

  return { ratings, history };
}
