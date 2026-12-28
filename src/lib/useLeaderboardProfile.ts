import { useCallback, useEffect, useState } from "react";
import type { LeaderboardProfile } from "../types";
import { loadSupabase } from "../auth/client";
import { fetchProfile, LeaderboardError, saveProfile } from "./leaderboardApi";

export interface LeaderboardProfileState {
  profile: LeaderboardProfile | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
  save: (next: LeaderboardProfile) => Promise<Extract<LeaderboardError["code"], "taken" | "blocked" | "failed"> | null>;
  leave: () => Promise<boolean>;
}

export function useLeaderboardProfile(userId: string | null): LeaderboardProfileState {
  const [profile, setProfile] = useState<LeaderboardProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Whose profile has arrived. Until it matches, the effect below may not even have started yet.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    setProfile(null);
    setError(false);
    if (!userId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    loadSupabase()
      .then((client) => (client ? fetchProfile(client, userId) : null))
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
        setLoadedFor(userId);
      });
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  const save = useCallback(
    async (next: LeaderboardProfile) => {
      if (!userId || error) return "failed" as const;
      try {
        const client = await loadSupabase();
        if (!client) return "failed" as const;
        await saveProfile(client, userId, next);
        setProfile(next);
        return null;
      } catch (e) {
        if (e instanceof LeaderboardError && (e.code === "taken" || e.code === "blocked")) return e.code;
        return "failed" as const;
      }
    },
    [userId, error],
  );

  const leave = useCallback(async () => {
    if (!profile) return true;
    return (await save({ ...profile, leaderboardOptIn: false })) === null;
  }, [profile, save]);

  return { profile, loading: loading || (!!userId && loadedFor !== userId), error, retry, save, leave };
}
