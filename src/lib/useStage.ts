import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { barTab, isVisibleTab, stageForTab, unlockedTabs, visibleTabs, type BarTab, type Tab } from "../components/tabs";
import { effectiveStage, hasStoredStage, loadShowAll, loadStageHigh, saveShowAll, saveStageHigh, stageFor, type Stage } from "./stage";

interface Options {
  accountId: string | null;
  authLoading: boolean;
  cloudStatus: string;
  hasLeaderboard: boolean;
  passed: number;
  hasLevel: boolean;
  initialActivity: () => boolean;
  tab: Tab;
  setTab: Dispatch<SetStateAction<Tab>>;
}

export function useStage({ accountId, authLoading, cloudStatus, hasLeaderboard, passed, hasLevel, initialActivity, tab, setTab }: Options) {
  const [showAll, setShowAll] = useState(() => loadShowAll(accountId));
  const [hadActivity, setHadActivity] = useState(
    () =>
      !hasStoredStage(accountId) && initialActivity(),
  );
  const activityCounts = hadActivity && !hasStoredStage(accountId);
  const computedStage = stageFor(passed, hasLevel, activityCounts);
  const noteActivity = useCallback(
    (on: boolean) => {
      if (on && hasStoredStage(accountId)) return;
      setHadActivity(on);
    },
    [accountId],
  );
  const [stageHigh, setStageHigh] = useState<Stage>(() => loadStageHigh(accountId));
  const stage = effectiveStage(computedStage, stageHigh, showAll);
  const tabs = visibleTabs(stage);
  const [freshTabs, setFreshTabs] = useState<Tab[]>([]);
  const [menuDot, setMenuDot] = useState(false);
  const barFresh: BarTab[] = [...(freshTabs.includes("progress") ? ["progress" as const] : []), ...(menuDot ? ["menu" as const] : [])];
  const showAllRef = useRef(showAll);
  showAllRef.current = showAll;
  const stageHighRef = useRef(stageHigh);
  stageHighRef.current = stageHigh;
  const markFresh = useCallback(
    (from: number, to: number) => {
      if (showAllRef.current) return;
      const before = unlockedTabs(from, hasLeaderboard);
      // My stats unlocks with Progress, which is marked new already.
      const added = unlockedTabs(to, hasLeaderboard).filter((x) => !before.includes(x) && x !== "stats");
      setFreshTabs((prev) => [...prev, ...added.filter((x) => !prev.includes(x))]);
      if (added.some((x) => barTab(x) === "menu")) setMenuDot(true);
    },
    [hasLeaderboard],
  );
  useEffect(() => {
    if (!isVisibleTab(tab, stage, hasLeaderboard)) setTab("train");
  }, [stage, tab, hasLeaderboard, setTab]);
  function chooseShowAll(on: boolean) {
    setShowAll(on);
    saveShowAll(on, accountId);
  }
  function reveal(tab: Tab, mark = false) {
    const need = stageForTab(tab) as Stage;
    if (stage >= need) return;
    const next = Math.max(stageHigh, need) as Stage;
    setStageHigh(next);
    saveStageHigh(next, accountId);
    if (mark) markFresh(stage, next);
  }
  const stageReady = !authLoading && (accountId === null || cloudStatus === "ready" || cloudStatus === "error");
  const stageAccount = useRef<string | null | undefined>(undefined);
  const synced = accountId === null || cloudStatus === "ready";
  useEffect(() => {
    if (!stageReady) return;
    if (!synced) {
      if (stageAccount.current !== accountId) setShowAll((on) => (on && !hasStoredStage(accountId)) || loadShowAll(accountId));
      setStageHigh((high) => Math.max(high, loadStageHigh(accountId), computedStage) as Stage);
      return;
    }
    const previous = stageAccount.current;
    const first = previous !== accountId;
    stageAccount.current = accountId;
    const signedIn = accountId !== null && (previous === null || (previous === undefined && !hasStoredStage(accountId)));
    const stored = loadStageHigh(accountId);
    if (first) {
      const keepAll = signedIn && showAllRef.current && !loadShowAll(accountId);
      setShowAll(keepAll || loadShowAll(accountId));
      if (keepAll) saveShowAll(true, accountId);
    }
    const next = Math.max(stored, computedStage, signedIn ? stageHighRef.current : 0) as Stage;
    setStageHigh(next);
    const seeded = hasStoredStage(accountId);
    if (next <= stored && seeded) return;
    saveStageHigh(next, accountId);
    if (first || next <= stored) return;
    markFresh(stored, next);
  }, [stageReady, synced, computedStage, accountId, markFresh]);
  return { showAll, stage, tabs, freshTabs, setFreshTabs, menuDot, setMenuDot, barFresh, noteActivity, chooseShowAll, reveal };
}
