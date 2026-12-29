// What an account had on this device that may not have reached it yet, set aside when another account signs
// in. It is stored under the owner's id and only that account reads it again.
import type { Tree } from "../types";
import type { SavedProgress } from "./cloud";
import { loadLiftLog } from "./lifts";
import { loadPlayerLevel, loadPlayerStep, loadProgress } from "./progress";
import { loadResults } from "./results";
import { loadSessions } from "./sessions";
import { loadPracticeDays, loadStreakState } from "./streak";
import { getOwner } from "./localOwner";
import { mergeSnapshots, loadSnapshots, type RatingSnapshot } from "./ratingHistory";
import { hasUnsavedChanges, loadAccountCopy } from "./sync";
import { mergeEvents, type XpEvent } from "./xp";
import { loadXp } from "./xpSync";

interface Kept {
  /** False while another account has the device: a retry must not set aside what that account did since. */
  open: boolean;
  progress: SavedProgress | null;
  /** The account's copy `progress` started from, so undos and level changes replay too. */
  base: SavedProgress | null;
  xp: XpEvent[];
  ratings: RatingSnapshot[];
}

const key = (treeId: string, userId: string) => `skill-tree:${treeId}:kept:${userId}`;
const deletedKey = (userId: string) => `skill-tree:deleted-account:${userId}`;

// What the device holds, not what a tab has in memory: an old tab's list would undo what a newer tab saved.
function storedProgress(tree: Tree): SavedProgress {
  return {
    done: [...loadProgress(tree)],
    playerLevel: loadPlayerLevel(tree),
    playerStep: loadPlayerStep(tree.id),
    practiceDays: loadPracticeDays(tree.id),
    streak: loadStreakState(tree.id),
    liftLog: loadLiftLog(tree),
    results: loadResults(tree),
    sessions: loadSessions(tree),
  };
}

/** Removes everything set aside for a deleted account, and stops anything more being set aside for it. */
export function dropKept(userId: string): void {
  try {
    localStorage.setItem(deletedKey(userId), "1");
    for (const k of Object.keys(localStorage)) if (k.endsWith(`:kept:${userId}`)) localStorage.removeItem(k);
  } catch {
    // Storage can be blocked, and then nothing was kept either.
  }
}

function isDeleted(userId: string): boolean {
  try {
    return localStorage.getItem(deletedKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function loadKept(treeId: string, userId: string): Kept | null {
  try {
    const raw = localStorage.getItem(key(treeId, userId));
    if (!raw) return null;
    const k = JSON.parse(raw) as Partial<Kept>;
    const p = k.progress;
    const whole = !!p && Array.isArray(p.done) && Array.isArray(p.practiceDays) && !!p.streak;
    return { open: k.open === true, progress: whole ? p : null, base: k.base ?? null, xp: mergeEvents(k.xp, []), ratings: mergeSnapshots(k.ratings, []) };
  } catch {
    return null;
  }
}

function store(treeId: string, userId: string, kept: Kept): void {
  try {
    if (kept.open && !kept.progress && kept.xp.length === 0 && kept.ratings.length === 0) localStorage.removeItem(key(treeId, userId));
    else localStorage.setItem(key(treeId, userId), JSON.stringify(kept));
  } catch {
    // Storage can be full or blocked. Only what already reached the account is then safe.
  }
}

/** Called before another account's data replaces `owner`'s. */
export function keepFor(tree: Tree, owner: string): void {
  const treeId = tree.id;
  const before = loadKept(treeId, owner);
  if (isDeleted(owner) || (before && !before.open)) return;
  const theirs = (kind: string) => [null, owner].includes(getOwner(treeId, kind));
  const unsaved = hasUnsavedChanges(treeId);
  store(treeId, owner, {
    open: false,
    progress: unsaved ? storedProgress(tree) : null,
    base: unsaved ? loadAccountCopy(treeId, owner) : null,
    // A retest changes no progress, so the ledger is kept whether or not the progress was saved.
    xp: mergeEvents(before?.xp, theirs("xp") ? loadXp(treeId) : []),
    ratings: mergeSnapshots(before?.ratings, theirs("ratings") ? loadSnapshots(treeId) : []),
  });
}

/** The progress is in the account, or back on the device as its own. The ledgers stay until they are pushed. */
export function releaseKeptProgress(treeId: string, userId: string): void {
  const kept = loadKept(treeId, userId);
  if (kept) store(treeId, userId, { ...kept, open: true, progress: null, base: null });
}

export function releaseKeptLedger(treeId: string, userId: string, ledger: "xp" | "ratings"): void {
  const kept = loadKept(treeId, userId);
  if (kept) store(treeId, userId, { ...kept, [ledger]: [] });
}
