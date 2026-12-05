import { useEffect, useState } from "react";
import type { Tree } from "../types";
import { loadSessions, saveSessions, setSkillsOn, skillsOn, type SessionEntry } from "../lib/sessions";
import { storageWorks } from "./useLiftLog";

export interface Sessions {
  sessions: SessionEntry[];
  on: (date: string) => string[];
  set: (date: string, skillIds: string[]) => void;
  clear: () => void;
  replace: (sessions: SessionEntry[]) => void;
}

export function useSessions(tree: Tree): Sessions {
  const [sessions, setSessions] = useState(() => loadSessions(tree));
  // When the browser blocks saving, the saved list always reads as empty, so changes start from this visit's copy.
  const [canSave] = useState(storageWorks);
  const current = () => (canSave ? loadSessions(tree) : sessions);

  useEffect(() => {
    // Keep the same array when nothing changed, so an unrelated storage event doesn't rebuild the progress.
    const reload = () => setSessions((current) => {
      const next = loadSessions(tree);
      return JSON.stringify(next) === JSON.stringify(current) ? current : next;
    });
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [tree]);

  function update(next: SessionEntry[]) {
    setSessions(next);
    saveSessions(tree.id, next);
  }

  return {
    sessions,
    on: (date) => skillsOn(sessions, date),
    set(date, skillIds) {
      update(setSkillsOn(tree, current(), date, skillIds));
    },
    clear() {
      update([]);
    },
    replace(next) {
      update(next);
    },
  };
}
