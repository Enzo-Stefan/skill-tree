import { useEffect, useMemo, useRef, useState } from "react";
import { Wordmark } from "./components/Wordmark";
import { treesIn, upcomingTrees } from "./data";
import { activeBranch, activeTree, saveActiveBranch, saveActiveTree, switchTree, treeSummaries } from "./lib/activeTree";
import { Header } from "./components/Header";
import { TrainMore } from "./components/TrainMore";
import { TrainChooser } from "./components/TrainChooser";
import { TOUR_STEPS } from "./components/tour";
import { tutorialDue } from "./lib/tutorial";
import { useTourStart } from "./components/useTourStart";
import { trainState, type TrainNav } from "./components/trainNav";
import { useTrainNav } from "./components/useTrainNav";
import { usePageHistory } from "./components/usePageHistory";
import { PlayOfTheDay } from "./components/PlayOfTheDay";
import { THEORY_TREE } from "./data/theory";
import { clearAnswer } from "./lib/theory";
import { hasNewActivity, NO_ACTIVITY } from "./lib/stage";
import { syncedAccount } from "./lib/sync";
import type { TestRuns } from "./components/TestMode";
import { SkillPanel } from "./components/SkillPanel";
import { SkillPage } from "./components/SkillPage";
import { usePageFocus } from "./lib/usePageFocus";
import { useMediaQuery } from "./components/useMediaQuery";
import type { Toast, ToastAction } from "./components/toast";
import { ToastView } from "./components/ToastView";
import { useSheetHistory } from "./components/useSheetHistory";
import { leaveScreen, useExitTransition } from "./lib/exitTransition";
import { LevelUpBanner } from "./components/LevelUpBanner";
import { useCelebration } from "./components/useCelebration";
import { clearCelebrated } from "./lib/celebration";
import { useToday } from "./components/useToday";
import { useShareFlow } from "./components/useShareFlow";
import { usePracticeLog } from "./components/usePracticeLog";
import { useSkillActions } from "./components/useSkillActions";
import { AreasScreen } from "./components/AreasScreen";
import { TabBar } from "./components/TabBar";
import { barTab, isMenuScreen, TABS, type Tab } from "./components/tabs";
import { MenuScreen } from "./components/MenuScreen";
import { BackButton } from "./components/BackButton";
import { CareerView } from "./components/CareerView";
import { useStage } from "./lib/useStage";
import { useLedger } from "./lib/useLedger";
import { TrainingScreen } from "./components/TrainingScreen";
import { usePlan } from "./components/usePlan";
import { ProgressScreen } from "./components/ProgressScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { useAuth } from "./auth/useAuth";
import type { SavedProgress } from "./lib/cloud";
import { skillFromSearch, withoutSkillParam } from "./lib/skillLink";
import { useSkillLinks } from "./components/useSkillLinks";
import { loadWelcomeSkipped } from "./lib/welcome";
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
  needsPlacementTest,
  dayKey,
  daysThisWeek,
  levelUpDue,
  savePracticeDays,
  weekCanCount,
  weekOf,
} from "./lib/streak";
import { useLiftLog } from "./components/useLiftLog";
import { useResults } from "./components/useResults";
import { useSessions } from "./components/useSessions";
import { useCloudSync } from "./lib/useCloudSync";
import { levelStepOf } from "./lib/ratings";
import { atTopStep, nextTier } from "./lib/mastery";
import { useCard } from "./lib/useCard";
import { useAccountActions } from "./components/useAccountActions";
import { LeaderboardScreen } from "./components/LeaderboardScreen";
import { challengeCards } from "./lib/dashboard";
import { AppDialogs } from "./components/AppDialogs";
import { useLeaderboardProfile } from "./lib/useLeaderboardProfile";
import { LEADERBOARD_TREE } from "./lib/leaderboardApi";
import { language, t } from "./i18n";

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
  const sheetInHistory = useRef(false);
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
  // Test counts left by Back, so opening the test again carries on. Each account gets its own.
  const { testRuns } = useMemo(() => ({ accountId, testRuns: new Map() as TestRuns }), [accountId]);
  const cloud = useCloudSync({ tree, userId: auth.account?.id ?? null, progress, apply: applySaved, onMessage: showToast });
  const { showAll, stage, tabs, freshTabs, setFreshTabs, setMenuDot, barFresh, noteActivity, chooseShowAll, reveal } = useStage({
    accountId,
    dataOwner: () => syncedAccount(tree.id),
    authLoading: auth.loading,
    cloudStatus: cloud.status,
    hasLeaderboard,
    passed: done.size,
    hasLevel: playerLevelId !== null,
    initialActivity: () =>
      planState.added.length > 0 ||
      practiceDays.length > 0 ||
      streakState.since !== null ||
      sessions.sessions.length > 0 ||
      lifts.log.length > 0 ||
      results.results.length > 0,
    tab,
    setTab,
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const { card: playerCard, setCard: setPlayerCard, pending: cardPending, failed: cardFailed, flush: flushCard } = useCard(accountId, cloud.status, showToast, auth.loading);
  const progressLoading = auth.loading || (!!auth.account && (cloud.status === "off" || cloud.status === "loading"));
  const levelUnknown = progressLoading && playerLevelId === null;
  const changeLevel = hasLevels && !levelUnknown ? openPicker : undefined;
  const cardUnknown = auth.loading || cardPending || cardFailed;
  const cardIncomplete = cardUnknown && (playerCard.position === null || playerCard.foot === null);
  const { accountAuth, flushAll, switchLanguage } = useAccountActions({ auth, cloud, flushCard, showToast });

  const treeChoices = treeSummaries(trees, tree, upcomingTrees).map((choice) =>
    choice.active ? { ...choice, done: tree.skills.filter((s) => done.has(s.id)).length } : choice,
  );

  async function switchToTree(id: string) {
    await flushAll();
    window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
    switchTree(trees, tree, id);
  }

  function applySaved(p: SavedProgress, foreign: boolean) {
    const saved = { practiceDays: p.practiceDays, streakSince: p.streak.since, sessions: p.sessions ?? [], liftLog: p.liftLog ?? [], results: p.results ?? [] };
    const local = { practiceDays, streakSince: streakState.since, sessions: sessions.sessions, liftLog: lifts.log, results: results.results };
    if (hasNewActivity(saved, foreign ? NO_ACTIVITY : local)) {
      noteActivity(true);
    }
    setDone(new Set(p.done));
    lifts.replace(p.liftLog ?? []);
    results.replace(p.results ?? []);
    sessions.replace(p.sessions ?? []);
    setPracticeDays(p.practiceDays);
    savePracticeDays(tree.id, p.practiceDays);
    setPlayerLevelId(p.playerLevel);
    setPlayerStep(p.playerStep);
    updateStreak(p.streak);
    if (p.playerLevel) {
      savePlayerLevel(tree.id, p.playerLevel);
      savePlayerStep(tree.id, p.playerStep);
      setPickerOpen(false);
    } else if (playerLevelId !== null) {
      // An account without a level (another account, or reset elsewhere). A guest's own level arrives merged in `p`.
      clearPlayerLevel(tree.id);
      setLevelAsked(false);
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

  const { nav, setNav, navRef, switching, setSwitching, moreOpen, setMoreOpen, stepHere, openPart, showSkill, stepBack, pickArea } = useTrainNav({
    tree,
    link,
    done,
    selectedId,
    setSelectedId,
    setSheetOpen,
    chooseBranch,
    select,
    switchToTree,
  });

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
  function replayTour() {
    setTourDue(false);
    goTo("train");
    setTourStep(0);
  }

  const { openPage, closePage, poppingMenuScreen } = usePageHistory({
    tree,
    trees,
    link,
    tabRef,
    setTab,
    setPageId,
    setSelectedId,
    setSheetOpen,
    navRef,
    setNav,
    setSwitching,
    switchToTree,
    pickerOpenRef,
    answeredLevelRef,
    sheetInHistory,
  });

  usePageFocus(pageId, focusSkill);

  const { copySkillLink, challengeMate } = useSkillLinks({ tree, results, showToast });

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

  // These marks only mean something while the sheet or Menu screen is open. After a reload they would leave a
  // step that Back appears to do nothing on, so drop them.
  useEffect(() => {
    const { skillSheet, menuScreen } = window.history.state ?? {};
    if (skillSheet || menuScreen) window.history.replaceState({ ...window.history.state, skillSheet: false, menuScreen: null }, "");
  }, []);

  useSheetHistory(isPhone, sheetOpen, () => closeSheet(), () => setSheetOpen(true), sheetInHistory);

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
    testRuns.clear();
    setSelectedId(tree.skills[0].id);
    setBranchId(null);
    saveActiveBranch(tree.id, null);
    setSheetOpen(false);
    setLevelAsked(false);
    window.history.replaceState(trainState(window.history.state, null), "");
    setNav(null);
    showToast(t.app.resetDone);
  }

  const { streak, xp, own, shownXp, ratings, ratingHistory, mastery, tiers, passDays, theoryDays } = useLedger({
    tree,
    accountId: auth.account?.id ?? null,
    cloudStatus: cloud.status,
    done,
    practiceDays,
    streakState,
    sessions,
    results,
    planState,
    playerLevelId,
    playerStep,
    today,
  });
  const suggested = nextSkill(tree, done);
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
  useTourStart({
    userId,
    authLoading: auth.loading,
    cloudStatus: cloud.status,
    hasPlayed,
    tourDue,
    setTourDue,
    tourStep,
    setTourStep,
    onFirstScreen: !dialogOpen && tab === "train" && !nav && pageId === null && !sheetOpen,
  });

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
    setFreshTabs((prev) => prev.filter((x) => x !== next && !(next === "stats" && x === "progress")));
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
    // From the tab bar the page's history entries are taken off too, or Back would have steps that show nothing.
    if (pageId && fromTabBar) closePage();
    else if (pageId) {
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
        onChangeLevel={levelUnknown ? undefined : openPicker}
        lifts={lifts}
        timeLimit={timeLimit(tree, skill, rung)}
        results={results}
        levelId={playerLevelId}
        planAdded={planState.added.includes(id)}
        onTogglePlan={() => {
          if (!planState.added.includes(id)) reveal("plan", true);
          planState.toggleAdded(id);
        }}
        testRuns={testRuns}
        onCopyLink={copySkillLink}
        onOpenPage={beside ? openPage : undefined}
        onOpenSkill={beside ? select : openPage}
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
        <div className="brandbar"><Wordmark /></div>
        <div className="train" hidden={tab !== "train" || pageId !== null} ref={trainRef}>
          <Header
            tree={tree}
            doneCount={done.size}
            playerLevelName={playerRungName}
            onChangeLevel={changeLevel}
          />
          {nextUp && !stepHere && !progressLoading && <LevelUpBanner onYes={() => setTestOpen(true)} onLater={askLater} />}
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
                stats={{ xp: shownXp.total, daysThisWeek: daysThisWeek(practiceDays, today), streakWeeks: streak }}
              />
              {!view && tree.id === THEORY_TREE && !progressLoading && (
                <div className="train-play">
                  <PlayOfTheDay treeId={tree.id} day={today} level={playerLevelId} events={xp.events} onAnswer={xp.recordPlay} />
                </div>
              )}
              {!view && (
                <TrainMore
                  tree={tree}
                  xp={shownXp}
                  done={done}
                  plan={planState.plan}
                  ticks={planState.ticks}
                  sessions={sessions.sessions}
                  today={today}
                  suggested={suggested}
                  hasLevels={hasLevels}
                  playerLevelId={playerLevelId}
                  practiceDays={practiceDays}
                  streakSince={streakState.since}
                  streak={streak}
                  trainedToday={trainedToday}
                  treeName={treeName}
                  open={moreOpen}
                  onToggleMore={setMoreOpen}
                  onToggleTrained={toggleTrainedToday}
                  onOpenAreas={() => goTo("areas")}
                  onOpenToday={() => goTo("plan")}
                  onOpenSkill={showSkill}
                />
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
            onBack={leaveMenuScreen}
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
              <BackButton onClick={leaveMenuScreen} />
              <h1 id="career-title" className="screen-title">{t.career.career}</h1>
            </div>
            <CareerView tree={tree} done={done} practiceDays={practiceDays} today={today} sessions={sessions.sessions} results={results.results} playerLevelId={playerLevelId} xpEvents={xp.events} ratingHistory={ratingHistory ?? []} liftLog={lifts.log} own={own} />
          </section>
        )}
        {(tab === "progress" || tab === "stats") && (
          <ProgressScreen
            onBack={tab === "stats" ? leaveMenuScreen : undefined}
            tree={tree}
            xp={shownXp}
            ratings={hasLevels ? ratings : undefined}
            ratingHistory={ratingHistory}
            hasProgress={done.size > 0}
            card={auth.loading || cardIncomplete ? undefined : playerCard}
            onCardChange={setPlayerCard}
            onShareCard={() => shareProfileCard(ratings, auth.loading ? { position: null, foot: null } : playerCard)}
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
            onBack={leaveMenuScreen}
            auth={accountAuth}
            treeName={tree.shortName ?? tree.title}
            playerLevelName={playerRungName}
            onChangeLevel={changeLevel}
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
      <AppDialogs
        tree={tree}
        auth={auth}
        welcomeOpen={welcomeOpen}
        setWelcomeHidden={setWelcomeHidden}
        setWelcomeSkipped={setWelcomeSkipped}
        pickerOpen={pickerOpen}
        setPickerOpen={setPickerOpen}
        playerLevelId={playerLevelId}
        pickLevel={pickLevel}
        answeredLevel={answeredLevel}
        pickerOpener={pickerOpener}
        testOpen={testOpen}
        setTestOpen={setTestOpen}
        nextForTest={nextForTest}
        placementRung={placementRung}
        setPlacementId={setPlacementId}
        moveTo={moveTo}
        markTrainedToday={markTrainedToday}
        askLater={askLater}
        profileOpen={profileOpen}
        setProfileOpen={setProfileOpen}
        leaderboard={leaderboard}
        showToast={showToast}
        tourStep={tourStep}
        setTourStep={setTourStep}
        tab={tab}
        celebration={celebration}
        sharing={sharing}
        setSharing={setSharing}
        sharingCard={sharingCard}
        setSharingCard={setSharingCard}
      />
      <ToastView toast={toast} onGone={() => setToast(null)} />
    </div>
  );
}
