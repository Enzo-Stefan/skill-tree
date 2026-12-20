import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { treesIn, upcomingTrees } from "./data";
import { activeBranch, activeTree, saveActiveBranch, saveActiveTree, switchTree, treeSummaries } from "./lib/activeTree";
import { Header } from "./components/Header";
import { branchFocusSkill } from "./components/treeView";
import { Dashboard } from "./components/Dashboard";
import { Disclosure } from "./components/Disclosure";
import { TrainChooser } from "./components/TrainChooser";
import { Tutorial } from "./components/Tutorial";
import { TOUR_STEPS } from "./components/tour";
import { saveTutorialSeen, tutorialDue } from "./lib/tutorial";
import { readTrainNav, trainState, type TrainNav } from "./components/trainNav";
import { PlayOfTheDay } from "./components/PlayOfTheDay";
import { THEORY_TREE } from "./data/theory";
import { clearAnswer, theoryDaysFromLedger } from "./lib/theory";
import { passDaysFromLedger } from "./lib/challengeRewards";
import { SkillPanel } from "./components/SkillPanel";
import { SkillPage } from "./components/SkillPage";
import { usePageFocus } from "./lib/usePageFocus";
import { useMediaQuery } from "./components/useMediaQuery";
import { browserShare } from "./lib/browserShare";
import type { Toast, ToastAction } from "./components/toast";
import { ToastView } from "./components/ToastView";
import { useSheetHistory } from "./components/useSheetHistory";
import { leaveScreen, useExitTransition } from "./lib/exitTransition";
import { LevelPicker } from "./components/LevelPicker";
import { LevelUpBanner } from "./components/LevelUpBanner";
import { CelebrationBurst } from "./components/CelebrationBurst";
import { useCelebration } from "./components/useCelebration";
import { clearCelebrated } from "./lib/celebration";
import { LevelTestDialogs } from "./components/LevelTestDialogs";
import { PracticeBar, TrainedButton } from "./components/PracticeBar";
import { useToday } from "./components/useToday";
import { ShareDialog } from "./components/ShareDialog";
import { useShareFlow } from "./components/useShareFlow";
import { usePracticeLog } from "./components/usePracticeLog";
import { useSkillActions } from "./components/useSkillActions";
import { AreasScreen } from "./components/AreasScreen";
import { TabBar } from "./components/TabBar";
import { barTab, isMenuScreen, isVisibleTab, MENU_SCREENS, stageForTab, TABS, unlockedTabs, visibleTabs, type BarTab, type Tab } from "./components/tabs";
import { MenuScreen } from "./components/MenuScreen";
import { CareerView } from "./components/CareerView";
import { effectiveStage, loadShowAll, hasStoredStage, loadStageHigh, saveShowAll, saveStageHigh, stageFor, type Stage } from "./lib/stage";
import { TrainingScreen } from "./components/TrainingScreen";
import { usePlan } from "./components/usePlan";
import { ProgressScreen } from "./components/ProgressScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { useAuth } from "./auth/useAuth";
import { loadSupabase } from "./auth/client";
import { hasCloudProgress, type SavedProgress } from "./lib/cloud";
import { SignInDialog } from "./components/SignInDialog";
import { challengeResult, challengeText, shareChallenge } from "./lib/challenge";
import { bestResult, resultDirection } from "./lib/results";
import { skillFromSearch, skillUrl, withoutSkillParam } from "./lib/skillLink";
import { loadWelcomeSkipped, saveWelcomeSkipped } from "./lib/welcome";
import {
  clearPlayerLevel,
  levelInfo,
  loadPlayerLevel,
  loadPlayerStep,
  loadLevelAsked,
  loadProgress,
  nextRung,
  nextSkill,
  progressSummary,
  rungName,
  saveLevelAsked,
  savePlayerLevel,
  savePlayerStep,
  saveProgress,
  targetFor,
  timeLimit,
  type Rung,
} from "./lib/progress";
import {
  canPickLevel,
  needsPlacementTest,
  dayKey,
  daysThisWeek,
  levelUpDue,
  savePracticeDays,
  streakWeeks,
  weekCanCount,
  weekNudge,
  weekOf,
} from "./lib/streak";
import { useLiftLog } from "./components/useLiftLog";
import { useResults } from "./components/useResults";
import { useSessions } from "./components/useSessions";
import { useCloudSync } from "./lib/useCloudSync";
import { useXp } from "./lib/useXp";
import { useOwnAchievements } from "./lib/useOwnAchievements";
import { withOwnXp } from "./lib/ownAchievements";
import { completedMissionKeys } from "./lib/missions";
import { useRatings } from "./lib/useRatings";
import { levelStepOf } from "./lib/ratings";
import { atTopStep, masteryOf, nextTier } from "./lib/mastery";
import { useCard } from "./lib/useCard";
import { LeaderboardScreen } from "./components/LeaderboardScreen";
import { challengeCards } from "./lib/dashboard";
import { LeaderboardProfileDialog } from "./components/LeaderboardProfileDialog";
import { useLeaderboardProfile } from "./lib/useLeaderboardProfile";
import { LEADERBOARD_TREE } from "./lib/leaderboardApi";
import { chooseLanguage, language, t, type Language } from "./i18n";

const trees = treesIn(language);

export default function App() {
  const [link] = useState(() => skillFromSearch(trees, window.location.search));
  const [tree] = useState(() => link?.tree ?? activeTree(trees));
  const auth = useAuth();
  const [welcomeSkipped, setWelcomeSkipped] = useState(loadWelcomeSkipped);
  const [welcomeHidden, setWelcomeHidden] = useState(false);
  useEffect(() => {
    if (!auth.loading && auth.account) setWelcomeHidden(true);
  }, [auth.loading, auth.account]);
  const welcomeOpen = auth.configured && !auth.loading && !auth.account && !welcomeSkipped && !welcomeHidden;
  const lifts = useLiftLog(tree);
  const results = useResults(tree);
  const sessions = useSessions(tree);
  const [done, setDone] = useState<Set<string>>(() => loadProgress(tree));
  const [selectedId, setSelectedId] = useState(link?.skillId ?? tree.skills[0].id);
  // Not in the URL: Google sign-in comes back with its tokens in the address's # part.
  const [tab, setTab] = useState<Tab>("train");
  const tabRef = useRef(tab);
  const lastTab = useRef(tab);
  useEffect(() => {
    tabRef.current = tab;
    const from = lastTab.current;
    lastTab.current = tab;
    if (from === tab) return;
    if (isMenuScreen(tab)) {
      const title = [...document.querySelectorAll<HTMLElement>(".content .screen-title")].find((el) => !el.closest("[hidden]"));
      title?.setAttribute("tabindex", "-1");
      title?.focus({ preventScroll: true });
    } else if (tab === "menu" && isMenuScreen(from)) {
      document.querySelector<HTMLElement>(`.menu-item[data-tab="${from}"]`)?.focus({ preventScroll: true });
    }
  }, [tab]);
  const { celebration, celebrate, dismiss: dismissCelebration } = useCelebration(done);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastCount = useRef(0);
  // Where Train was scrolled when you left it. Some browsers reset a scroll area that gets hidden.
  const trainRef = useRef<HTMLDivElement>(null);
  const trainScroll = useRef<number[]>([]);
  // Keep in sync with the phone media query in index.css. The height clause catches phones held sideways.
  const isPhone = useMediaQuery("(max-width: 700px), (max-height: 500px) and (pointer: coarse)");
  const [branchId, setBranchId] = useState<string | null>(
    () => (link && tree.skills.find((s) => s.id === link.skillId)?.branch) || activeBranch(tree),
  );
  const [areasPage, setAreasPage] = useState<string | null>(null);
  const [pageId, setPageId] = useState<string | null>(link?.skillId ?? null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // The tutorial only changes what is drawn: the real chooser step and sheet stay as they were.
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [tourDue, setTourDue] = useState(() => !link && tutorialDue(trees));
  const tourScreen = tourStep === null ? null : TOUR_STEPS[tourStep].screen;
  // Stays mounted briefly after closing so the sheet can slide away.
  const sheetExit = useExitTransition(sheetOpen || tourScreen === "skill");
  const [playerLevelId, setPlayerLevelId] = useState<string | null>(() => loadPlayerLevel(tree));
  const hasLevels = (tree.playerLevels?.length ?? 0) > 0;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [levelAsked, setLevelAsked] = useState(() => loadLevelAsked(tree.id));
  function answeredLevel() {
    setPickerOpen(false);
    setLevelAsked(true);
    saveLevelAsked(tree.id);
  }
  const answeredLevelRef = useRef(answeredLevel);
  useEffect(() => {
    answeredLevelRef.current = answeredLevel;
  });
  // Read by the popstate handler: Back dismissing the question counts as answering it.
  const pickerOpenRef = useRef(pickerOpen);
  useEffect(() => {
    pickerOpenRef.current = pickerOpen;
  }, [pickerOpen]);
  const pickerOpener = useRef<HTMLElement | null>(null);
  function openPicker() {
    pickerOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPickerOpen(true);
  }
  const [playerStep, setPlayerStep] = useState(() => loadPlayerStep(tree.id));
  const rung: Rung | null = playerLevelId ? { levelId: playerLevelId, step: playerStep } : null;
  const playerRungName = rungName(tree, rung);
  const { practiceDays, setPracticeDays, streakState, updateStreak, toggleTrainedToday, markTrainedToday } = usePracticeLog(tree);
  const [testOpen, setTestOpen] = useState(false);
  const [placementId, setPlacementId] = useState<string | null>(null);
  const today = useToday();
  const trainedToday = practiceDays.includes(today);
  const planState = usePlan(tree, done, playerLevelId, today);
  const nextUp = pickerOpen || testOpen || placementId ? null : levelUpDue(tree, rung, practiceDays, today, streakState);
  const nextForTest = levelUpDue(tree, rung, practiceDays, today, streakState);
  const placementRung: Rung | null = placementId ? { levelId: placementId, step: 1 } : null;

  const progress: SavedProgress = useMemo(
    () => ({ done: [...done], playerLevel: playerLevelId, playerStep, practiceDays, streak: streakState, liftLog: lifts.log, results: results.results, sessions: sessions.sessions }),
    [done, playerLevelId, playerStep, practiceDays, streakState, lifts.log, results.results, sessions.sessions],
  );
  const leaderboard = useLeaderboardProfile(auth.account?.id ?? null);
  const hasLeaderboard = tree.id === LEADERBOARD_TREE;
  const accountId = auth.account?.id ?? null;
  const [showAll, setShowAll] = useState(() => loadShowAll(accountId));
  const [hadActivity, setHadActivity] = useState(
    () =>
      !hasStoredStage(accountId) &&
      (planState.added.length > 0 ||
      practiceDays.length > 0 ||
      streakState.since !== null ||
      sessions.sessions.length > 0 ||
      lifts.log.length > 0 ||
      results.results.length > 0),
  );
  const computedStage = stageFor(done.size, playerLevelId !== null, hadActivity);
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
      const added = unlockedTabs(to, hasLeaderboard).filter((x) => !before.includes(x));
      setFreshTabs((prev) => [...prev, ...added.filter((x) => !prev.includes(x))]);
      if (added.some((x) => barTab(x) === "menu")) setMenuDot(true);
    },
    [hasLeaderboard],
  );
  useEffect(() => {
    if (!isVisibleTab(tab, stage, hasLeaderboard)) setTab("train");
  }, [stage, tab, hasLeaderboard]);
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
  const [profileOpen, setProfileOpen] = useState(false);
  const cloud = useCloudSync({ tree, userId: auth.account?.id ?? null, progress, apply: applySaved, onMessage: showToast });
  const { card: playerCard, setCard: setPlayerCard, pending: cardPending } = useCard(auth.account?.id ?? null, cloud.status, showToast);
  const stageReady = !auth.loading && (accountId === null || cloud.status === "ready" || cloud.status === "error");
  const stageAccount = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!stageReady) return;
    const previous = stageAccount.current;
    const first = previous !== accountId;
    stageAccount.current = accountId;
    const signedIn = previous === null && accountId !== null;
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
  }, [stageReady, computedStage, accountId, markFresh]);
  const progressLoading = auth.loading || (!!auth.account && (cloud.status === "off" || cloud.status === "loading"));
  const cardUnknown = auth.loading || cardPending;
  const positionUnknown = cardUnknown && playerCard.position === null;
  const cardIncomplete = cardUnknown && (playerCard.position === null || playerCard.foot === null);
  const accountAuth = {
    ...auth,
    signOut: async () => {
      await cloud.flush();
      await auth.signOut();
    },
    deleteAccount: async () => {
      cloud.discard();
      return auth.deleteAccount();
    },
  };

  const treeChoices = treeSummaries(trees, tree, upcomingTrees).map((choice) =>
    choice.active ? { ...choice, done: tree.skills.filter((s) => done.has(s.id)).length } : choice,
  );

  async function switchToTree(id: string) {
    await Promise.race([cloud.flush(), new Promise((resolve) => window.setTimeout(resolve, 3000))]);
    window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
    switchTree(trees, tree, id);
  }

  async function switchLanguage(code: Language | null) {
    await Promise.race([cloud.flush(), new Promise((resolve) => window.setTimeout(resolve, 3000))]);
    if (chooseLanguage(code) === "notSaved") showToast(t.app.languageNotSaved);
  }

  function applySaved(p: SavedProgress) {
    if (!hasStoredStage(accountId) && (p.practiceDays.length > 0 || p.streak.since !== null || (p.sessions?.length ?? 0) > 0 || (p.liftLog?.length ?? 0) > 0 || (p.results?.length ?? 0) > 0)) {
      setHadActivity(true);
    }
    setDone(new Set(p.done));
    lifts.replace(p.liftLog ?? []);
    results.replace(p.results ?? []);
    sessions.replace(p.sessions ?? []);
    setPracticeDays(p.practiceDays);
    savePracticeDays(tree.id, p.practiceDays);
    if (p.playerLevel) {
      setPlayerLevelId(p.playerLevel);
      savePlayerLevel(tree.id, p.playerLevel);
      setPlayerStep(p.playerStep);
      savePlayerStep(tree.id, p.playerStep);
      updateStreak(p.streak);
      setPickerOpen(false);
    }
  }

  function finishSession() {
    markTrainedToday();
    showToast(t.training.finished);
  }

  function askLater() {
    setTestOpen(false);
    updateStreak({ ...streakState, askedWeek: weekOf(dayKey(new Date())) });
  }

  function moveTo(next: Rung) {
    const moved = rung !== null && (next.levelId !== rung.levelId || next.step !== rung.step);
    if (moved) updateStreak({ since: weekOf(dayKey(new Date())), askedWeek: null });
    setPlayerLevelId(next.levelId);
    savePlayerLevel(tree.id, next.levelId);
    setPlayerStep(next.step);
    savePlayerStep(tree.id, next.step);
    showToast(t.app.showingTargets(rungName(tree, next) ?? ""));
  }

  function pickLevel(id: string) {
    answeredLevel();
    if (needsPlacementTest(tree, playerLevelId, id)) {
      setPlacementId(id);
      return;
    }
    moveTo({ levelId: id, step: id === playerLevelId ? playerStep : 1 });
  }

  function chooseBranch(id: string | null) {
    setBranchId(id);
    saveActiveBranch(tree.id, id);
  }

  useEffect(() => {
    if (link) saveActiveTree(link.tree.id);
  }, [link]);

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

  // The level is asked the first time a part is opened, not before anything is shown.
  const askLevel = tab === "train" && !!stepHere?.branch && pageId === null && hasLevels && playerLevelId === null && !levelAsked && !auth.loading && (!auth.account || cloud.status === "ready");
  useEffect(() => {
    if (askLevel) setPickerOpen(true);
  }, [askLevel]);

  // The tutorial's skill is the one every part starts with.
  const tourSkill = tourScreen === "skill" ? tree.skills.find((s) => s.branch === null && s.requires.length === 0)?.id : undefined;
  const view: TrainNav | null =
    tourScreen === null ? stepHere
    : tourScreen === "areas" ? null
    : { tree: tree.id, branch: tourScreen === "parts" ? null : tree.branches[0].id };

  const userId = auth.account?.id ?? null;
  const hasPlayed = done.size > 0 || practiceDays.length > 0 || playerLevelId !== null;
  useEffect(() => {
    if (hasPlayed) setTourDue(false);
  }, [hasPlayed]);
  const [unusedAccountId, setUnusedAccountId] = useState<string | null>(null);
  useEffect(() => {
    if (!tourDue || !userId || cloud.status !== "ready") return;
    let active = true;
    loadSupabase()
      .then(async (client) => {
        if (!client) return;
        const used = await hasCloudProgress(client, userId);
        if (!active) return;
        if (used) setTourDue(false);
        else setUnusedAccountId(userId);
      })
      .catch((e: unknown) => console.warn(e));
    return () => {
      active = false;
    };
  }, [tourDue, userId, cloud.status]);

  function replayTour() {
    setTourDue(false);
    goTo("train");
    setTourStep(0);
  }

  function endTour() {
    setTourStep(null);
    // After the chooser has gone back to where it was.
    window.setTimeout(() => document.querySelector<HTMLElement>(".chooser-title")?.focus({ preventScroll: true }));
  }

  const pageInHistory = useRef(false);
  const closingToTree = useRef(false);
  function openPage(id: string) {
    setSelectedId(id);
    setSheetOpen(false);
    const depth = (pageInHistory.current ? (window.history.state?.pageDepth ?? 0) : 0) + 1;
    window.history.pushState({ ...window.history.state, skillPage: true, pageDepth: depth }, "", skillUrl(window.location.href, id, tree.id));
    pageInHistory.current = true;
    setPageId(id);
    window.scrollTo(0, 0);
  }

  function closePage() {
    // Only step back over entries this session pushed (after a reload history.state can still say skillPage while
    // the previous entry is another site). Following prerequisites stacks entries, so go back over all of them.
    const depth = pageInHistory.current ? (window.history.state?.pageDepth ?? 0) : 0;
    if (depth > 0) {
      pageInHistory.current = false;
      closingToTree.current = link !== null;
      window.history.go(-depth);
      return;
    }
    window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
    setPageId(null);
  }

  const switchRef = useRef(switchToTree);
  useEffect(() => {
    switchRef.current = switchToTree;
  });
  const goingHome = useRef(false);
  const poppingMenuScreen = useRef(false);
  useEffect(() => {
    const onPop = () => {
      if (poppingMenuScreen.current) {
        poppingMenuScreen.current = false;
        return;
      }
      const menuScreen = window.history.state?.menuScreen;
      if (isMenuScreen(tabRef.current) && !menuScreen) {
        setTab("menu");
        return;
      }
      if (tabRef.current === "menu" && MENU_SCREENS.includes(menuScreen)) {
        setTab(menuScreen);
        return;
      }
      if (goingHome.current) {
        goingHome.current = false;
        window.history.replaceState(trainState(window.history.state, null), "", withoutSkillParam(window.location.href));
        setPageId(null);
        return;
      }
      const step = readTrainNav(window.history.state);
      // Back onto a step of another area (after switching area from inside a part): go back to that area.
      if (step && step.tree !== tree.id && trees.some((x) => x.id === step.tree)) {
        setSwitching(step.tree);
        void switchRef.current(step.tree);
        return;
      }
      if (step?.tree !== navRef.current?.tree || step?.branch !== navRef.current?.branch) {
        navRef.current = step;
        setNav(step);
        setSwitching(null);
        setSheetOpen(false);
        if (pickerOpenRef.current) answeredLevelRef.current();
      }
      if (closingToTree.current) {
        closingToTree.current = false;
        window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
        setPageId(null);
        return;
      }
      const open = skillFromSearch([tree], window.location.search);
      setPageId(open?.skillId ?? null);
      if (open) setSelectedId(open.skillId);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [tree]);

  usePageFocus(pageId, focusSkill);

  function copySkillLink(id: string) {
    const url = skillUrl(window.location.href, id, tree.id);
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(url))
      .then(() => showToast(t.app.linkCopied))
      .catch(() => window.prompt(t.panel.copyLink, url));
  }

  function challengeMate(skillId: string) {
    const skill = tree.skills.find((s) => s.id === skillId);
    const better = skill ? resultDirection(tree, skill) : null;
    const value = bestResult(tree, results.results, skillId)?.value;
    if (!skill || !better || value === undefined) return;
    const url = skillUrl(window.location.href, skillId, tree.id);
    const text = challengeText(skill.name, challengeResult(value), better, url);
    void shareChallenge(t.challenge.title(skill.name), text, t.challenge.copyPrompt, () => showToast(t.challenge.copied), browserShare());
  }

  function select(id: string) {
    setSelectedId(id);
    setSheetOpen(true);
  }

  // By id, not "whatever had focus": iOS Safari doesn't focus a button on tap, and the sheet can
  // switch skills while open.
  // If the Train view is hidden (the toast's Undo can be tapped from Progress or Settings), focus
  // goes to the current tab's button instead of falling to the page.
  function focusSkill(id: string) {
    const buttons = trainRef.current?.querySelectorAll<HTMLElement>(`[data-skill-id="${CSS.escape(id)}"]`) ?? [];
    const visible = Array.from(buttons).find((b) => b.offsetParent !== null);
    const target = visible ?? document.querySelector<HTMLElement>('.tabbar [aria-current="page"]');
    target?.focus();
  }

  function closeSheet(id = selectedId) {
    setSheetOpen(false);
    focusSkill(id);
  }

  // The history entry only means something while the sheet is open. After a reload it would be an empty step
  // that Back appears to do nothing on, so drop its mark.
  useEffect(() => {
    if (window.history.state?.skillSheet) window.history.replaceState({ ...window.history.state, skillSheet: false }, "");
  }, []);

  useSheetHistory(isPhone, sheetOpen, () => closeSheet(), () => setSheetOpen(true));

  useEffect(() => saveProgress(tree.id, done), [tree.id, done]);

  function showToast(text: string, action?: ToastAction) {
    setToast({ id: ++toastCount.current, text, action });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(progressSummary(tree, done, rung, t.summary));
      showToast(t.app.copied);
    } catch {
      showToast(t.app.copyFailed);
    }
  }

  function reset() {
    dismissCelebration();
    clearCelebrated(tree.id);
    setDone(new Set());
    setPlayerLevelId(null);
    setPlayerStep(1);
    clearPlayerLevel(tree.id);
    setPracticeDays([]);
    savePracticeDays(tree.id, []);
    updateStreak({ since: null, askedWeek: null });
    lifts.clear();
    results.clear();
    sessions.clear();
    xp.reset();
    own.clear();
    clearAnswer(tree.id);
    planState.clearTicks();
    setTestOpen(false);
    setSelectedId(tree.skills[0].id);
    setBranchId(null);
    saveActiveBranch(tree.id, null);
    setSheetOpen(false);
    setLevelAsked(false);
    window.history.replaceState(trainState(window.history.state, null), "");
    setNav(null);
    showToast(t.app.resetDone);
  }

  const streak = streakWeeks(practiceDays, streakState.since, today);
  const missionKeys = useMemo(() => completedMissionKeys(tree, planState.plan, planState.ticks, today), [tree, planState.plan, planState.ticks, today]);
  const xp = useXp(tree, auth.account?.id ?? null, cloud.status, done, practiceDays, {
    streakWeeks: streak,
    streakSince: streakState.since,
    sessions: sessions.sessions,
    today,
    missionKeys,
    levelIndex: (tree.playerLevels ?? []).findIndex((l) => l.id === playerLevelId),
    results: results.results.length,
  });
  const own = useOwnAchievements(tree.id, auth.account?.id ?? null, cloud.status);
  const shownXp = useMemo(() => withOwnXp(xp, own.items), [xp, own.items]);
  const { ratings, history: ratingHistory } = useRatings(tree, auth.account?.id ?? null, cloud.status, done, playerLevelId, playerStep, today, xp.mastery);
  const mastery = useMemo(() => masteryOf(xp.events), [xp.events]);
  const tiers = useMemo(() => new Map(Object.entries(xp.mastery)), [xp.mastery]);
  const suggested = nextSkill(tree, done);
  const passDays = useMemo(() => passDaysFromLedger(xp.events), [xp.events]);
  const { complete, retest, undo } = useSkillActions({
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
    sheetOpen,
    closeSheet,
    focusSkill,
  });
  const { sharing, setSharing, sharingCard, setSharingCard, shareProgress, shareSticker, sharePage, shareProfileCard } = useShareFlow({
    tree,
    done,
    tiers,
    playerRungName,
    streak,
  });

  // First visit only: on the untouched first screen, once the welcome dialog is gone and
  // any account's progress has arrived.
  const dialogOpen = welcomeOpen || moreOpen || pickerOpen || testOpen || placementId !== null || profileOpen || sharing !== null || sharingCard !== null;
  const tourReady =
    tourDue && !auth.loading && !dialogOpen && (!userId || (cloud.status === "ready" && unusedAccountId === userId)) &&
    tab === "train" && !nav && pageId === null && !sheetOpen && !hasPlayed && tourStep === null;
  useEffect(() => {
    if (!tourReady) return;
    setTourDue(false);
    saveTutorialSeen();
    setTourStep(0);
  }, [tourReady]);
  const theoryDays = useMemo(() => theoryDaysFromLedger(xp.events), [xp.events]);

  const treeName = tree.shortName ?? tree.title;

  function trainScrollers(): HTMLElement[] {
    const train = trainRef.current;
    const tree = train?.querySelector<HTMLElement>(".tree-wrap");
    return [train, train?.querySelector<HTMLElement>(".train-col"), tree].filter((e): e is HTMLElement => !!e);
  }

  useEffect(() => {
    if (tab !== "train") return;
    trainScrollers().forEach((e, i) => (e.scrollTop = trainScroll.current[i] ?? e.scrollTop));
  }, [tab]);

  function continueSuggested() {
    if (!suggested) return;
    trainScroll.current = [];
    goTo("train");
    showSkill(suggested);
  }

  function leaveMenuScreen() {
    if (window.history.state?.menuScreen) window.history.back();
    else goTo("menu");
  }

  function goTo(next: Tab, fromTabBar = false) {
    reveal(next);
    setFreshTabs((prev) => prev.filter((x) => x !== next));
    if (next === "menu") setMenuDot(false);
    if (next !== tab) {
      const content = document.querySelector<HTMLElement>(".content");
      content?.setAttribute("data-dir", TABS.indexOf(barTab(next)) >= TABS.indexOf(barTab(tab)) ? "next" : "back");
      if (!isPhone) leaveScreen(content);
    }
    if (tab === "train") trainScroll.current = trainScrollers().map((e) => e.scrollTop);
    if (next !== tab) dismissCelebration();
    const openedFromMenu = tab === "menu" && isMenuScreen(next);
    const leavingMenuScreen = isMenuScreen(tab) && !isMenuScreen(next) && window.history.state?.menuScreen;
    setTab(next);
    setSheetOpen(false);
    if (openedFromMenu) window.history.pushState({ ...window.history.state, menuScreen: next }, "");
    else if (leavingMenuScreen && fromTabBar) {
      poppingMenuScreen.current = true;
      window.history.back();
    } else if (leavingMenuScreen) window.history.replaceState({ ...window.history.state, menuScreen: null }, "");
    if (pageId) {
      window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
      setPageId(null);
    }
  }

  function panel(beside: boolean) {
    const id = beside ? (tourSkill ?? selectedId) : pageId!;
    const skill = tree.skills.find((s) => s.id === id)!;
    return (
      <SkillPanel
        tree={tree}
        done={done}
        skillId={id}
        onComplete={complete}
        onUndo={undo}
        onShareCard={shareSticker}
        onRetest={retest}
        nextTier={nextTier(mastery[id])}
        atTopStep={atTopStep(mastery[id])}
        levelStep={levelStepOf(tree, playerLevelId, playerStep)}
        onClose={beside && isPhone ? () => closeSheet() : undefined}
        playerLevelName={playerRungName}
        target={targetFor(tree, skill, rung, language)}
        onChangeLevel={openPicker}
        lifts={lifts}
        timeLimit={timeLimit(tree, skill, rung)}
        results={results}
        levelId={playerLevelId}
        planAdded={planState.added.includes(id)}
        onTogglePlan={() => {
          if (!planState.added.includes(id)) reveal("plan", true);
          planState.toggleAdded(id);
        }}
        onCopyLink={copySkillLink}
        onOpenPage={beside ? openPage : undefined}
        onChallenge={challengeMate}
        hidden={beside && isPhone && (pickerOpen || testOpen || placementId !== null)}
        passSecondary={beside && !isPhone && branchId !== null && done.size === 0}
      />
    );
  }

  return (
    <div className="app">
      <TabBar
        active={barTab(tab)}
        tabs={tabs}
        fresh={barFresh}
        onChange={(next) => goTo(next, true)}
        rank={levelInfo(tree.levels, done.size).current.name}
        summary={[t.header.skillsCount(done.size, tree.skills.length), ...(playerRungName ? [playerRungName] : [])]}
      />
      <div className="content">
        <div className="train" hidden={tab !== "train" || pageId !== null} ref={trainRef}>
          <Header
            tree={tree}
            doneCount={done.size}
            playerLevelName={playerRungName}
            onChangeLevel={hasLevels ? openPicker : undefined}
          />
          {nextUp && !stepHere && <LevelUpBanner onYes={() => setTestOpen(true)} onLater={askLater} />}
          <main data-sheet-closing={sheetExit.closing || undefined}>
            <div className="train-col">
              <TrainChooser
                tree={tree}
                trees={treeChoices}
                done={done}
                tiers={tiers}
                nav={view}
                suggested={suggested}
                celebration={celebration}
                switching={switching}
                onPickArea={pickArea}
                onPickPart={openPart}
                onBack={stepBack}
                onOpenSkill={select}
              />
              {!view && tree.id === THEORY_TREE && !positionUnknown && (
                <div className="train-play">
                  <PlayOfTheDay treeId={tree.id} day={today} level={playerLevelId} events={xp.events} onAnswer={xp.recordPlay} />
                </div>
              )}
              {!view && (
              <div className="train-more">
                <Disclosure title={t.chooser.more} group open={moreOpen} onToggle={setMoreOpen}>
                  <div className="switcher">
                    <div className="area-row">
                      <button type="button" className="area-pill" aria-label={t.areas.change(treeName)} onClick={() => goTo("areas")}>
                        {treeName}
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                      </button>
                    </div>
                  </div>
                  <Dashboard
                    tree={tree}
                    xp={shownXp}
                    done={done}
                    plan={planState.plan}
                    ticks={planState.ticks}
                    sessions={sessions.sessions}
                    today={today}
                    rank={levelInfo(tree.levels, done.size).current.name}
                    suggested={suggested}
                    onOpenToday={() => goTo("plan")}
                    nudge={hasLevels && playerLevelId ? weekNudge(practiceDays, streakState.since, today) : null}
                    practice={
                      hasLevels &&
                      playerLevelId && (
                        <PracticeBar
                          daysThisWeek={daysThisWeek(practiceDays, today)}
                          days={practiceDays}
                          today={today}
                          streak={streak}
                        />
                      )
                    }
                    trainButton={hasLevels && playerLevelId && <TrainedButton trainedToday={trainedToday} onToggle={toggleTrainedToday} />}
                    onOpenSkill={showSkill}
                  />
                </Disclosure>
              </div>
              )}
            </div>
            {/* Not kept while Train is hidden, so a playing video stops. */}
            {tab === "train" && isPhone && sheetExit.mounted && !(pickerOpen || testOpen || placementId !== null) && (
              <div className="sheet-backdrop" aria-hidden="true" onClick={() => closeSheet()} />
            )}
            {tab === "train" && (isPhone ? sheetExit.mounted : sheetOpen || !!view?.branch) && panel(true)}
          </main>
        </div>
        {tab === "train" && pageId && (
          <SkillPage
            tree={tree}
            done={done}
            skill={tree.skills.find((s) => s.id === pageId)!}
            results={results.results}
            sessions={sessions.sessions}
            xpEvents={xp.events}
            onOpen={openPage}
            onBack={closePage}
          >
            {panel(false)}
          </SkillPage>
        )}
        {tab === "areas" && (
          <AreasScreen
            tree={tree}
            done={done}
            tiers={tiers}
            trees={treeChoices}
            branchId={branchId}
            page={areasPage}
            onPageChange={setAreasPage}
            onSwitchTree={switchToTree}
            onSharePage={sharePage}
            continueSkill={done.size > 0 ? suggested : null}
            onContinue={continueSuggested}
            onOpenSkill={(id) => {
              goTo("train");
              openPage(id);
            }}
          />
        )}
        {tab === "plan" && (
          <TrainingScreen
            tree={tree}
            state={planState}
            levelId={playerLevelId}
            today={today}
            practiceDays={practiceDays}
            onFinish={finishSession}
            suggestedName={suggested?.name}
            allDone={tree.skills.every((s) => done.has(s.id))}
            onOpenProgress={() => goTo("progress")}
            onPickSkill={continueSuggested}
          />
        )}
        {tab === "leaderboard" && hasLeaderboard && (
          <LeaderboardScreen
            tree={tree}
            auth={auth}
            profile={leaderboard.profile}
            profileLoading={leaderboard.loading}
            profileError={leaderboard.error}
            onRetryProfile={leaderboard.retry}
            onBack={leaveMenuScreen}
            onEditProfile={() => setProfileOpen(true)}
            onSignIn={() => void auth.signInWithGoogle()}
            onMessage={showToast}
          />
        )}
        {tab === "menu" && <MenuScreen showLeaderboard={hasLeaderboard} stage={stage} fresh={freshTabs} onOpen={goTo} />}
        {tab === "career" && (
          <section className="screen" aria-labelledby="career-title">
            <div className="screen-head">
              <h1 id="career-title" className="screen-title">{t.career.career}</h1>
            </div>
            <CareerView tree={tree} done={done} practiceDays={practiceDays} today={today} sessions={sessions.sessions} results={results.results} playerLevelId={playerLevelId} xpEvents={xp.events} ratingHistory={ratingHistory ?? []} liftLog={lifts.log} own={own} />
          </section>
        )}
        {tab === "progress" && (
          <ProgressScreen
            tree={tree}
            xp={shownXp}
            ratings={hasLevels ? ratings : undefined}
            ratingHistory={ratingHistory}
            hasProgress={done.size > 0}
            card={cardIncomplete ? undefined : playerCard}
            onCardChange={setPlayerCard}
            onShareCard={() => shareProfileCard(ratings, playerCard)}
            done={done}
            playerLevelName={playerRungName}
            playerStep={playerStep}
            levelTestAhead={nextRung(tree, rung) !== null}
            practiceDays={practiceDays}
            today={today}
            daysThisWeek={daysThisWeek(practiceDays, today)}
            weekCanCount={weekCanCount(streakState.since, today)}
            streakWeeks={streak}
            liftLog={lifts.log}
            challenges={challengeCards(today, { practiceDays, sessions: sessions.sessions, passDays, theoryDays }, undefined, tree.id, xp.events)}
            onShare={shareProgress}
            onPickLevel={hasLevels && !progressLoading ? () => setPickerOpen(true) : undefined}
            stage={stage}
          />
        )}
        {tab === "settings" && (
          <SettingsScreen
            auth={accountAuth}
            treeName={tree.shortName ?? tree.title}
            playerLevelName={playerRungName}
            onChangeLevel={hasLevels ? openPicker : undefined}
            onCopy={copy}
            onReset={reset}
            onLanguage={(code) => void switchLanguage(code)}
            onDeleted={() => showToast(t.app.accountDeleted)}
            leaderboard={hasLeaderboard ? leaderboard : undefined}
            onEditProfile={() => setProfileOpen(true)}
            onMessage={showToast}
            showAll={showAll}
            onShowAll={chooseShowAll}
            onReplayTutorial={replayTour}
          />
        )}
      </div>
      {welcomeOpen && (
        <SignInDialog
          welcome
          onGoogle={auth.signInWithGoogle}
          onClose={() => setWelcomeHidden(true)}
          onSkip={() => {
            saveWelcomeSkipped();
            setWelcomeSkipped(true);
          }}
        />
      )}
      {pickerOpen && !welcomeOpen && !auth.loading && tree.playerLevels && (
        <LevelPicker
          levels={tree.playerLevels}
          currentId={playerLevelId}
          onPick={pickLevel}
          canPick={(id) => canPickLevel(tree, playerLevelId, id)}
          onClose={answeredLevel}
          closeLabel={playerLevelId ? t.app.cancel : t.app.skipForNow}
          opener={pickerOpener.current}
        />
      )}
      <LevelTestDialogs
        tree={tree}
        test={testOpen ? nextForTest : null}
        placement={placementRung}
        onTestPass={(rung) => {
          setTestOpen(false);
          moveTo(rung);
          markTrainedToday();
        }}
        onTestNotYet={askLater}
        onTestDismiss={() => setTestOpen(false)}
        onPlacementPass={(rung) => {
          setPlacementId(null);
          moveTo(rung);
          markTrainedToday();
        }}
        onPlacementBack={() => {
          setPlacementId(null);
          setPickerOpen(true);
        }}
      />
      {profileOpen && !leaderboard.error && (
        <LeaderboardProfileDialog
          initial={leaderboard.profile}
          onClose={() => setProfileOpen(false)}
          onSave={async (next) => {
            const problem = await leaderboard.save(next);
            if (!problem) {
              setProfileOpen(false);
              showToast(t.leaderboardProfile.saved);
            }
            return problem;
          }}
        />
      )}
      {tourStep !== null && !welcomeOpen && !pickerOpen && <Tutorial step={tourStep} onStep={setTourStep} onClose={endTour} />}
      {celebration && <CelebrationBurst key={celebration.n} celebration={celebration} />}
      {sharing && <ShareDialog stats={sharing} onClose={() => setSharing(null)} />}
      {sharingCard && (
        <ShareDialog stats={sharingCard.stats} custom={sharingCard.custom} onClose={() => setSharingCard(null)} />
      )}
      <ToastView toast={toast} onGone={() => setToast(null)} />
    </div>
  );
}
