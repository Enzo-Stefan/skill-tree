import { useCallback, useEffect, useMemo, useState } from "react";
import { loadSupabase } from "../auth/client";
import type { SyncStatus } from "./useCloudSync";
import { addOwn, claimOwn, fetchOwn, liveOwn, loadOwn, mergeOwn, newOwnId, ownKey, pushOwn, removeAllOwn, removeOwn, sameOwn, saveOwn, type OwnAchievement } from "./ownAchievements";

export interface OwnAchievementsState {
  items: OwnAchievement[];
  add: (title: string, description: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export function useOwnAchievements(treeId: string, userId: string | null, status: SyncStatus): OwnAchievementsState {
  const [store, setStore] = useState(() => loadOwn(treeId));
  const [attempt, setAttempt] = useState(0);
  const { owner, items } = store;

  useEffect(() => saveOwn(treeId, store), [treeId, store]);

  useEffect(() => {
    // Another tab saved: merge its entries in rather than replacing ours.
    const reload = (e: StorageEvent) => {
      if (e.key !== null && e.key !== ownKey(treeId)) return;
      setStore((current) => {
        const saved = loadOwn(treeId);
        if (saved.owner !== current.owner) return current;
        const items = mergeOwn(current.items, saved.items);
        return sameOwn(items, current.items) ? current : { owner: current.owner, items };
      });
    };
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [treeId]);

  useEffect(() => {
    if (userId) setStore((current) => claimOwn(treeId, current, userId));
  }, [treeId, userId]);

  useEffect(() => {
    const retry = () => setAttempt((n) => n + 1);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);

  useEffect(() => {
    if (!userId || status !== "ready" || owner !== userId) return;
    let active = true;
    const timer = window.setTimeout(() => {
      loadSupabase()
        .then(async (client) => {
          if (!client || !active) return;
          const account = await fetchOwn(client, treeId);
          if (!active) return;
          const merged = mergeOwn(account, items);
          if (!sameOwn(merged, items)) setStore((current) => (current.owner === userId ? { owner: userId, items: mergeOwn(merged, current.items) } : current));
          else if (!sameOwn(merged, account)) await pushOwn(client, treeId, merged);
        })
        .catch((e: unknown) => console.warn("Own achievements sync failed", e));
    }, 800);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [treeId, userId, status, owner, items, attempt]);

  const add = useCallback((title: string, description: string) => {
    const id = newOwnId();
    const now = new Date().toISOString();
    setStore((current) => ({ ...current, items: addOwn(current.items, title, description, id, now) }));
  }, []);
  const remove = useCallback((id: string) => setStore((current) => ({ ...current, items: removeOwn(current.items, id) })), []);
  const clear = useCallback(() => setStore((current) => ({ ...current, items: removeAllOwn(current.items) })), []);

  return useMemo(() => ({ items: liveOwn(items), add, remove, clear }), [items, add, remove, clear]);
}
