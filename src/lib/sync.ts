import type { SupabaseClient } from "@supabase/supabase-js";
import type { Tree } from "../types";
import { cleanProgress, fetchCloudProgress, saveCloudProgress, syncOnSignIn, type SavedProgress } from "./cloud";
import { replayLiftLog } from "./lifts";
import { replayResults, resultKeys } from "./results";
import { replaySessions, sessionKeys } from "./sessions";

const syncedKey = (treeId: string) => `skill-tree:${treeId}:synced-account`;
const liftsSyncedKey = (treeId: string) => `skill-tree:${treeId}:synced-lifts`;
const resultsSyncedKey = (treeId: string) => `skill-tree:${treeId}:synced-results`;
const unsavedKey = (treeId: string) => `skill-tree:${treeId}:unsaved`;

export const isSyncedAccountKey = (treeId: string, key: string | null) => key === syncedKey(treeId);

export function syncedAccount(treeId: string): string | null {
  try {
    return localStorage.getItem(syncedKey(treeId));
  } catch {
    return null;
  }
}

export function belongsToOtherAccount(treeId: string, userId: string): boolean {
  const owner = syncedAccount(treeId);
  return owner !== null && owner !== userId;
}

export function forgetOtherAccount(treeId: string): void {
  try {
    localStorage.removeItem(syncedKey(treeId));
    localStorage.removeItem(unsavedKey(treeId));
    localStorage.removeItem(liftsSyncedKey(treeId));
    localStorage.removeItem(resultsSyncedKey(treeId));
  } catch {
    // Storage can be blocked; there is then nothing stored to forget.
  }
}

export function isSyncedHere(treeId: string, userId: string): boolean {
  try {
    return localStorage.getItem(syncedKey(treeId)) === userId;
  } catch {
    return false;
  }
}

export function liftsSyncedHere(treeId: string, userId: string): boolean {
  try {
    return localStorage.getItem(liftsSyncedKey(treeId)) === userId;
  } catch {
    return false;
  }
}

export function resultsSyncedHere(treeId: string, userId: string): boolean {
  try {
    return localStorage.getItem(resultsSyncedKey(treeId)) === userId;
  } catch {
    return false;
  }
}

export function markSyncedHere(treeId: string, userId: string): void {
  try {
    localStorage.setItem(syncedKey(treeId), userId);
    localStorage.setItem(liftsSyncedKey(treeId), userId);
    localStorage.setItem(resultsSyncedKey(treeId), userId);
  } catch {
    // Storage can be blocked. Then the next load merges again, which loses nothing.
  }
}

export function hasUnsavedChanges(treeId: string): boolean {
  try {
    return localStorage.getItem(unsavedKey(treeId)) === "1";
  } catch {
    return true;
  }
}

export function setUnsavedChanges(treeId: string, unsaved: boolean): void {
  try {
    if (unsaved) localStorage.setItem(unsavedKey(treeId), "1");
    else localStorage.removeItem(unsavedKey(treeId));
  } catch {
    // Storage can be blocked. hasUnsavedChanges() then says true, which merges and loses nothing.
  }
}

const accountCopyKey = (treeId: string) => `skill-tree:${treeId}:account-copy`;

export function loadAccountCopy(treeId: string, userId: string): SavedProgress | null {
  try {
    const raw = localStorage.getItem(accountCopyKey(treeId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { userId?: unknown; progress?: SavedProgress };
    const p = parsed.progress;
    if (parsed.userId !== userId || !p || !Array.isArray(p.done) || !Array.isArray(p.practiceDays) || !p.streak) return null;
    return p;
  } catch {
    return null;
  }
}

export function saveAccountCopy(treeId: string, userId: string, p: SavedProgress): void {
  try {
    localStorage.setItem(accountCopyKey(treeId), JSON.stringify({ userId, progress: p }));
  } catch {
    // Storage can be blocked. Then the next merge keeps everything from both copies, which loses nothing.
  }
}

/** `yieldRung`: keep the account's level and streak start if they moved since `base`, for changes set aside long ago. */
export function rebaseProgress(tree: Tree, account: SavedProgress | null, base: SavedProgress, local: SavedProgress, yieldRung = false): SavedProgress {
  const l = cleanProgress(tree, local);
  if (!account) return l;
  const a = cleanProgress(tree, account);
  const b = cleanProgress(tree, base);
  const replay = (onto: string[], from: string[], to: string[]) => {
    const before = new Set(from);
    const after = new Set(to);
    const out = new Set(onto);
    for (const x of to) if (!before.has(x)) out.add(x);
    for (const x of from) if (!after.has(x)) out.delete(x);
    return [...out];
  };
  const moved = (p: SavedProgress) => p.playerLevel !== b.playerLevel || p.playerStep !== b.playerStep || p.streak.since !== b.streak.since;
  const rungChanged = moved(l) && !(yieldRung && moved(a));
  const rung = rungChanged ? l : a;
  const askedWeek = l.streak.askedWeek !== b.streak.askedWeek ? l.streak.askedWeek : rung.streak.askedWeek;
  return {
    done: replay(a.done, b.done, l.done),
    playerLevel: rung.playerLevel,
    playerStep: rung.playerStep,
    practiceDays: replay(a.practiceDays, b.practiceDays, l.practiceDays).sort(),
    streak: { since: rung.streak.since, askedWeek },
    liftLog: replayLiftLog(tree, a.liftLog ?? [], b.liftLog ?? [], l.liftLog ?? []),
    results: replayResults(tree, a.results ?? [], b.results ?? [], l.results ?? []),
    sessions: replaySessions(tree, a.sessions ?? [], b.sessions ?? [], l.sessions ?? []),
  };
}

export function shouldMerge(treeId: string, userId: string): boolean {
  return (
    !isSyncedHere(treeId, userId) ||
    hasUnsavedChanges(treeId) ||
    !liftsSyncedHere(treeId, userId) ||
    !resultsSyncedHere(treeId, userId)
  );
}

export async function loadAccountProgress(
  client: SupabaseClient,
  userId: string,
  tree: Tree,
  local: SavedProgress,
  merge: boolean,
  base: SavedProgress | null = null,
  setAside = false,
): Promise<SavedProgress> {
  if (merge && base) {
    const cloud = await fetchCloudProgress(client, userId, tree.id);
    const rebased = rebaseProgress(tree, cloud, base, local, setAside);
    await saveCloudProgress(client, userId, tree.id, rebased);
    return rebased;
  }
  if (merge) return syncOnSignIn(client, userId, tree, local);
  const cloud = await fetchCloudProgress(client, userId, tree.id);
  if (cloud) return cleanProgress(tree, cloud);
  const cleaned = cleanProgress(tree, local);
  await saveCloudProgress(client, userId, tree.id, cleaned);
  return cleaned;
}

export function sameProgress(a: SavedProgress, b: SavedProgress): boolean {
  const key = (p: SavedProgress) =>
    JSON.stringify({
      playerLevel: p.playerLevel,
      playerStep: p.playerStep,
      streak: { since: p.streak.since, askedWeek: p.streak.askedWeek },
      done: [...p.done].sort(),
      practiceDays: [...p.practiceDays].sort(),
      liftLog: (p.liftLog ?? []).map((e) => `${e.skillId}|${e.date}|${e.kg}`).sort(),
      results: resultKeys(p.results ?? []),
      sessions: sessionKeys(p.sessions ?? []),
    });
  return key(a) === key(b);
}
