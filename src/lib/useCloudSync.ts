import { useCallback, useEffect, useRef, useState } from "react";
import { loadSupabase } from "../auth/client";
import type { Tree } from "../types";
import { t } from "../i18n";
import { createCloudSaver, emptyProgress, type SavedProgress } from "./cloud";
import {
  belongsToOtherAccount,
  forgetOtherAccount,
  isSyncedAccountKey,
  isSyncedHere,
  loadAccountCopy,
  loadAccountProgress,
  markSyncedHere,
  rebaseProgress,
  sameProgress,
  saveAccountCopy,
  setUnsavedChanges,
  shouldMerge,
  syncedAccount,
} from "./sync";
import { getOwner, setOwner } from "./localOwner";
import { keepFor, loadKept, releaseKeptProgress } from "./kept";

export type SyncStatus = "off" | "loading" | "ready" | "error";

interface Options {
  tree: Tree;
  userId: string | null;
  progress: SavedProgress;
  /** `foreign` is true when what this device held belonged to another account, so it was set aside. */
  apply: (p: SavedProgress, foreign: boolean) => void;
  onMessage: (message: string) => void;
  reload?: () => void;
}

export function useCloudSync({ tree, userId, progress, apply, onMessage, reload = () => window.location.reload() }: Options) {
  const [loadState, setStatus] = useState<SyncStatus>("off");
  const [statusFor, setStatusFor] = useState<string | null>(null);
  // Right after an account switch the state still describes the previous account.
  const status: SyncStatus = !userId ? "off" : statusFor === userId ? loadState : "loading";
  const [attempt, setAttempt] = useState(0);
  const saver = useRef<ReturnType<typeof createCloudSaver> | null>(null);
  const lastSynced = useRef<SavedProgress | null>(null);
  const seen = useRef(progress);
  const fromAccount = useRef<SavedProgress | null>(null);
  const latest = useRef({ progress, apply, onMessage, reload });
  latest.current = { progress, apply, onMessage, reload };
  // Whose data this tab holds in memory. Another tab can change who the stored data belongs to, and then
  // nothing here may be saved as that account's, so the tab starts again from storage.
  const [openedFor] = useState(() => syncedAccount(tree.id));
  const holds = useRef(openedFor);
  const outdated = useCallback(() => {
    const owner = syncedAccount(tree.id);
    return owner !== null && owner !== holds.current;
  }, [tree]);

  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (isSyncedAccountKey(tree.id, e.key) && outdated()) latest.current.reload();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [tree, outdated]);

  useEffect(() => {
    if (sameProgress(progress, seen.current)) return;
    seen.current = progress;
    if (fromAccount.current && sameProgress(progress, fromAccount.current)) {
      fromAccount.current = null;
      return;
    }
    setUnsavedChanges(tree.id, true);
  }, [tree, progress]);

  useEffect(() => {
    if (!userId) {
      setStatus("off");
      return;
    }
    let active = true;
    setStatusFor(userId);
    setStatus("loading");
    if (outdated()) {
      latest.current.reload();
      return;
    }
    const snapshot = latest.current.progress;
    const foreign = belongsToOtherAccount(tree.id, userId);
    const previousAccount = foreign ? syncedAccount(tree.id) : null;
    const firstHere = !isSyncedHere(tree.id, userId);
    // Both before any await: the account copy is about to be replaced, and later taps are not the other account's.
    if (previousAccount) keepFor(tree, previousAccount);
    // Kept and still the synced account: another player signed in here and their load failed. What is stored
    // may hold their changes, so only the kept copy and the account count.
    const interrupted = isSyncedHere(tree.id, userId) && loadKept(tree.id, userId)?.open === false;
    if (isSyncedHere(tree.id, userId) && !interrupted) releaseKeptProgress(tree.id, userId);
    const theirs = foreign || interrupted;
    const kept = loadKept(tree.id, userId);
    const local = kept?.progress ?? (theirs ? emptyProgress() : snapshot);
    const merge = !!kept?.progress || (!theirs && shouldMerge(tree.id, userId));
    const base = kept?.progress ? kept.base : loadAccountCopy(tree.id, userId);
    loadSupabase()
      .then(async (client) => {
        if (!client) throw new Error("Accounts aren't set up.");
        const fromCloud = await loadAccountProgress(client, userId, tree, local, merge, base, !!kept?.progress);
        releaseKeptProgress(tree.id, userId);
        if (!active) return;
        saveAccountCopy(tree.id, userId, fromCloud);
        const changedMeanwhile = !sameProgress(latest.current.progress, snapshot);
        const loaded = changedMeanwhile ? rebaseProgress(tree, fromCloud, snapshot, latest.current.progress) : fromCloud;
        if (foreign) {
          for (const kind of ["xp", "ratings"]) if (getOwner(tree.id, kind) === null) setOwner(tree.id, kind, previousAccount!);
          forgetOtherAccount(tree.id);
        }
        markSyncedHere(tree.id, userId);
        holds.current = syncedAccount(tree.id); // not userId: storage may refuse the write
        saver.current = createCloudSaver(
          client,
          userId,
          tree.id,
          (detail) => {
            console.warn(detail);
            if (active) latest.current.onMessage(t.sync.saveFailed);
          },
          800,
          (saved, upToDate) => {
            if (active) saveAccountCopy(tree.id, userId, saved);
            // A save that finishes late must not clear the next account's flag.
            if (upToDate && isSyncedHere(tree.id, userId)) setUnsavedChanges(tree.id, false);
          },
        );
        lastSynced.current = loaded;
        if (changedMeanwhile) saver.current.save(loaded);
        else setUnsavedChanges(tree.id, false);
        fromAccount.current = sameProgress(loaded, latest.current.progress) ? null : loaded;
        latest.current.apply(loaded, foreign);
        setStatus("ready");
        if (firstHere) latest.current.onMessage(t.sync.signedIn);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setStatus("error");
        console.warn(e);
        latest.current.onMessage(t.sync.loadFailed);
      });
    return () => {
      active = false;
      void saver.current?.flush();
      saver.current = null;
      lastSynced.current = null;
    };
  }, [tree, userId, attempt, outdated]);

  useEffect(() => {
    if (status !== "error" && status !== "ready") return;
    const retry = () => (status === "error" ? setAttempt((n) => n + 1) : void saver.current?.flush());
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [status]);

  useEffect(() => {
    if (status !== "ready" || !saver.current || !lastSynced.current) return;
    if (sameProgress(progress, lastSynced.current)) return;
    lastSynced.current = progress;
    saver.current.save(progress);
  }, [status, progress]);

  const flush = useCallback(async () => {
    await saver.current?.flush();
  }, []);

  const discard = useCallback(() => {
    saver.current?.discard();
  }, []);

  return { status, flush, discard };
}
