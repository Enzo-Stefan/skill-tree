import { useState } from "react";
import type { Tree } from "../types";
import { dayKey, addTrainingDay, loadPracticeDays, loadStreakState, savePracticeDays, saveStreakState, type StreakState } from "../lib/streak";

export function usePracticeLog(tree: Tree) {
  const [practiceDays, setPracticeDays] = useState(() => loadPracticeDays(tree.id));
  const [streakState, setStreakState] = useState(() => loadStreakState(tree.id));

  function updateStreak(next: StreakState) {
    setStreakState(next);
    saveStreakState(tree.id, next);
  }

  function toggleTrainedToday() {
    const now = dayKey(new Date());
    const next = practiceDays.includes(now) ? practiceDays.filter((d) => d !== now) : [...practiceDays, now];
    setPracticeDays(next);
    savePracticeDays(tree.id, next);
  }

  function markTrainedToday() {
    const next = addTrainingDay(practiceDays, dayKey(new Date()));
    if (next === practiceDays) return;
    setPracticeDays(next);
    savePracticeDays(tree.id, next);
  }

  return { practiceDays, setPracticeDays, streakState, updateStreak, toggleTrainedToday, markTrainedToday };
}
