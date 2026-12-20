import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { Tree } from "../types";
import { branchFocusSkill } from "./treeView";
import { readTrainNav, trainState, type TrainNav } from "./trainNav";

interface Options {
  tree: Tree;
  link: { skillId: string } | null;
  done: Set<string>;
  selectedId: string;
  setSelectedId: Dispatch<SetStateAction<string>>;
  setSheetOpen: Dispatch<SetStateAction<boolean>>;
  chooseBranch: (id: string | null) => void;
  select: (id: string) => void;
  switchToTree: (id: string) => Promise<void>;
}

export function useTrainNav({ tree, link, done, selectedId, setSelectedId, setSheetOpen, chooseBranch, select, switchToTree }: Options) {
  // A skill link starts on its part, so closing the page lands there.
  const [nav, setNav] = useState<TrainNav | null>(() => {
    if (!link) return readTrainNav(window.history.state);
    const branch = tree.skills.find((s) => s.id === link.skillId)?.branch ?? null;
    const { pushed, depth } = readTrainNav(window.history.state) ?? {};
    return { tree: tree.id, branch, pushed, depth };
  });
  // The entry carries its own step, so it survives the reload that switching area does.
  const navRef = useRef(nav);
  useEffect(() => {
    navRef.current = nav;
  }, [nav]);
  useEffect(() => {
    if (link) window.history.replaceState({ ...window.history.state, train: navRef.current }, "");
  }, [link]);
  const [switching, setSwitching] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const stepHere = nav?.tree === tree.id ? nav : null;

  function pushStep(next: TrainNav) {
    const entry = { ...next, pushed: true, depth: (readTrainNav(window.history.state)?.depth ?? 0) + 1 };
    window.history.pushState(trainState(window.history.state, entry), "");
    navRef.current = entry;
    setNav(entry);
    setSheetOpen(false);
    setMoreOpen(false);
  }

  /** Opens a part (or the list of parts, for null), with the steps before it behind it for Back. */
  function openStep(branch: string | null) {
    const from = navRef.current?.tree === tree.id ? navRef.current : null;
    if (from && from.branch === branch) return;
    if (branch === null || !from) pushStep({ tree: tree.id, branch: null });
    if (branch === null) return;
    if (from?.branch) {
      const next = { ...from, branch };
      window.history.replaceState({ ...window.history.state, train: next }, "");
      navRef.current = next;
      setNav(next);
      setMoreOpen(false);
    } else pushStep({ tree: tree.id, branch });
  }

  function openPart(id: string) {
    chooseBranch(id);
    // Beside the list (desktop) show what is next: the shared start skill until it is passed.
    const start = tree.skills.find((s) => s.branch === null && s.requires.length === 0 && !done.has(s.id));
    setSelectedId((start ?? branchFocusSkill(tree, id, done))?.id ?? selectedId);
    openStep(id);
  }

  function showSkill(skill: { id: string; branch: string | null }) {
    if (skill.branch) openPart(skill.branch);
    else openStep(null);
    select(skill.id);
  }

  function stepBack() {
    // Only step back over an entry that was pushed: behind a skill link there may be another site.
    if (readTrainNav(window.history.state)?.pushed) {
      window.history.back();
      return;
    }
    const next = nav?.branch ? { tree: tree.id, branch: null } : null;
    window.history.replaceState(trainState(window.history.state, next), "");
    setNav(next);
    setSheetOpen(false);
  }

  function pickArea(id: string) {
    if (id === tree.id) {
      openStep(null);
      return;
    }
    setSwitching(id);
    pushStep({ tree: id, branch: null });
    void switchToTree(id);
  }

  return { nav, setNav, navRef, switching, setSwitching, moreOpen, setMoreOpen, stepHere, pushStep, openStep, openPart, showSkill, stepBack, pickArea };
}
