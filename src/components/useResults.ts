import { useEffect, useState } from "react";
import type { Tree } from "../types";
import { addResult, cleanResults, isNewBestResult, loadResults, removeResult, saveResults, type TestResult } from "../lib/results";
import { dayKey } from "../lib/streak";
import { storageWorks } from "./useLiftLog";

export interface SavedResult {
  result: TestResult;
  best: boolean;
}

export interface Results {
  results: TestResult[];
  add: (skillId: string, value: number) => SavedResult | null;
  remove: (result: TestResult) => void;
  clear: () => void;
  replace: (results: TestResult[]) => void;
}

export function useResults(tree: Tree): Results {
  const [results, setResults] = useState(() => loadResults(tree));
  // When the browser blocks saving, the saved list always reads as empty, so changes start from this visit's copy.
  const [canSave] = useState(storageWorks);
  const current = () => (canSave ? loadResults(tree) : results);

  useEffect(() => {
    // Keep the same array when nothing changed, so an unrelated storage event doesn't rebuild the progress.
    const reload = () => setResults((current) => {
      const next = loadResults(tree);
      return JSON.stringify(next) === JSON.stringify(current) ? current : next;
    });
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [tree]);

  function update(next: TestResult[]) {
    setResults(next);
    saveResults(tree.id, next);
  }

  return {
    results,
    add(skillId, value) {
      const result = { skillId, date: dayKey(new Date()), value };
      if (cleanResults(tree, [result]).length === 0) return null;
      const saved = current();
      const best = isNewBestResult(tree, saved, result);
      update(addResult(tree, saved, result));
      return { result, best };
    },
    remove(result) {
      update(removeResult(current(), result));
    },
    clear() {
      update([]);
    },
    replace(next) {
      update(next);
    },
  };
}
