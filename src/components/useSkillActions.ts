import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { t } from "../i18n";
import { heldKeys, loadCelebrated, markCelebrated, passCelebration } from "../lib/celebration";
import { levelInfo, newlyUnlocked } from "../lib/progress";
import { levelStepOf } from "../lib/ratings";
import type { XpState } from "../lib/useXp";
import type { Tree } from "../types";
import type { ScrollRequest } from "./SkillTree";
import type { ToastAction } from "./toast";
import { revealTarget } from "./treeView";
import { undoPass, withoutSkill } from "./undoPass";
import type { useCelebration } from "./useCelebration";

type Celebrations = ReturnType<typeof useCelebration>;

interface SkillActionsOptions {
  tree: Tree;
  done: Set<string>;
  setDone: Dispatch<SetStateAction<Set<string>>>;
  playerLevelId: string | null;
  playerStep: number;
  today: string;
  xp: XpState;
  celebrate: Celebrations["celebrate"];
  dismissCelebration: Celebrations["dismiss"];
  markTrainedToday: () => void;
  showToast: (text: string, action?: ToastAction) => void;
  setScrollTo: (request: ScrollRequest) => void;
  sheetOpen: boolean;
  closeSheet: (id: string) => void;
  focusSkill: (id: string) => void;
}

export function useSkillActions({
  tree,
  done,
  setDone,
  playerLevelId,
  playerStep,
  today,
  xp,
  celebrate,
  dismissCelebration,
  markTrainedToday,
  showToast,
  setScrollTo,
  sheetOpen,
  closeSheet,
  focusSkill,
}: SkillActionsOptions) {
  const doneRef = useRef(done);
  useEffect(() => {
    doneRef.current = done;
  }, [done]);

  function retest(id: string) {
    const skill = tree.skills.find((s) => s.id === id)!;
    const result = xp.retest(id, levelStepOf(tree, playerLevelId, playerStep));
    if (result === "silver") showToast(t.app.masterySilver(skill.name));
    else if (result === "gold") showToast(t.app.masteryGold(skill.name));
    else if (result === "maxed") showToast(t.app.masteryMaxed);
    else if (result === "tooSoon") showToast(t.app.masteryTooSoon);
  }

  function complete(id: string) {
    const skill = tree.skills.find((s) => s.id === id)!;
    const unlocked = newlyUnlocked(tree, done, id);
    const next = new Set(done).add(id);
    xp.recordPassDay(id, today);
    xp.recordPass(id, levelStepOf(tree, playerLevelId, playerStep));
    const before = levelInfo(tree.levels, done.size).current.name;
    const after = levelInfo(tree.levels, next.size).current.name;
    setDone(next);
    const party = passCelebration(tree, done, id, loadCelebrated(tree.id));
    celebrate(party);
    markCelebrated(tree.id, party?.keys ?? []);
    markTrainedToday();
    const reveal = revealTarget(unlocked);
    if (reveal) setScrollTo({ id: reveal.id });
    if (sheetOpen) closeSheet(id);
    const undoPassAction = { label: t.app.undo, accessibleLabel: t.app.undoPass(skill.name), run: () => undoPassed(id) };
    const message =
      after !== before ? t.app.newRank(after)
      : unlocked.length ? t.app.skillCompleteUnlocked(skill.name, unlocked.map((s) => s.name))
      : t.app.skillComplete(skill.name);
    showToast(party?.branch ? `${message} ${t.celebration.branchComplete(party.branch)}` : message, undoPassAction);
  }

  function undoPassed(id: string) {
    const skill = tree.skills.find((s) => s.id === id)!;
    const { blockers } = undoPass(tree, doneRef.current, id);
    if (blockers.length) {
      showToast(t.panel.undoFirst(blockers.map((s) => s.name)));
    } else {
      dismissCelebration();
      markCelebrated(tree.id, heldKeys(tree, doneRef.current));
      setDone((current) => undoPass(tree, current, id).done);
      showToast(t.app.undone(skill.name));
    }
    focusSkill(id);
  }

  function undo(id: string) {
    dismissCelebration();
    markCelebrated(tree.id, heldKeys(tree, done));
    setDone((current) => withoutSkill(current, id));
  }

  return { complete, retest, undo };
}
