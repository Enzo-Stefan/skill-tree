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
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  // True from the first render with an account, so nothing can be edited before the profile has arrived.
  const loading = userId !== null && loadedFor !== userId;
  const retry = useCallback(() => {
    setLoadedFor(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    setProfile(null);
    setError(false);
    setLoadedFor(null);
    if (!userId) return;
    let active = true;
    loadSupabase()
      .then((client) => (client ? fetchProfile(client, userId) : null))
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoadedFor(userId);
      });
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  const save = useCallback(
    async (next: LeaderboardProfile) => {
      if (!userId || loading || error) return "failed" as const;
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
    [userId, loading, error],
  );

  const leave = useCallback(async () => {
    if (!profile) return true;
    return (await save({ ...profile, leaderboardOptIn: false })) === null;
  }, [profile, save]);

  return { profile: loading ? null : profile, loading, error: !loading && error, retry, save, leave };
}
