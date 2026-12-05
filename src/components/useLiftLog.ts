import { useEffect, useState } from "react";
import type { Tree } from "../types";
import { addLiftEntry, isNewBest, loadLiftLog, removeLiftEntry, saveLiftLog, type LiftEntry } from "../lib/lifts";
import { dayKey } from "../lib/streak";

export interface LoggedLift {
  entry: LiftEntry;
  best: boolean;
}

export interface LiftLog {
  log: LiftEntry[];
  add: (skillId: string, kg: number) => LoggedLift | null;
  remove: (entry: LiftEntry) => void;
  clear: () => void;
  replace: (log: LiftEntry[]) => void;
}

export function useLiftLog(tree: Tree): LiftLog {
  const [log, setLog] = useState(() => loadLiftLog(tree));
  // When the browser blocks saving, the saved log always reads as empty, so changes start from this visit's copy.
  const [canSave] = useState(storageWorks);
  const current = () => (canSave ? loadLiftLog(tree) : log);

  // Another tab saved: show its entries here too. The event only fires in the other tabs.
  useEffect(() => {
    // Keep the same array when nothing changed, so an unrelated storage event doesn't rebuild the progress.
    const reload = () => setLog((current) => {
      const next = loadLiftLog(tree);
      return JSON.stringify(next) === JSON.stringify(current) ? current : next;
    });
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [tree]);

  function update(change: (saved: LiftEntry[]) => LiftEntry[]): LiftEntry[] {
    const next = change(current());
    setLog(next);
    saveLiftLog(tree.id, next);
    return next;
  }

  return {
    log,
    add(skillId, kg) {
      const entry = { skillId, date: dayKey(new Date()), kg };
      const saved = current();
      const next = addLiftEntry(tree, saved, entry);
      if (!next.some((e) => e.skillId === skillId && e.date === entry.date && e.kg === kg)) return null;
      const best = isNewBest(saved, entry);
      update(() => next);
      return { entry, best };
    },
    remove(entry) {
      update((saved) => removeLiftEntry(saved, entry));
    },
    clear() {
      update(() => []);
    },
    replace(next) {
      update(() => next);
    },
  };
}

export function storageWorks(): boolean {
  try {
    localStorage.setItem("skill-tree:storage-check", "1");
    localStorage.removeItem("skill-tree:storage-check");
    return true;
  } catch {
    return false;
  }
}
