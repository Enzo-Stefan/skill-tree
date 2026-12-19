import { useEffect, useMemo, useRef, useState } from "react";
import { treesIn, upcomingTrees } from "./data";
import { activeBranch, activeTree, saveActiveBranch, saveActiveTree, switchTree, treeSummaries } from "./lib/activeTree";
import { Header } from "./components/Header";
import { SkillTree, type ScrollRequest } from "./components/SkillTree";
import { SectionView } from "./components/SectionView";
import { branchFocusSkill } from "./components/treeView";
import { Dashboard } from "./components/Dashboard";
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
import { slideDirection, slideIn } from "./lib/areaSlide";
import { TREE_PANEL_ID } from "./components/treeView";
import { AreasScreen } from "./components/AreasScreen";
import { TabBar } from "./components/TabBar";
import { barTab, TABS, type Tab } from "./components/tabs";
import { MenuScreen } from "./components/MenuScreen";
import { CareerView } from "./components/CareerView";
import { TrainingScreen } from "./components/TrainingScreen";
import { usePlan } from "./components/usePlan";
import { ProgressScreen } from "./components/ProgressScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { useAuth } from "./auth/useAuth";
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
  loadProgress,
  nextRung,
  nextSkill,
  progressSummary,
  rungName,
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
import type { SavedProgress } from "./lib/cloud";
import { useCloudSync } from "./lib/useCloudSync";
import { useXp } from "./lib/useXp";
import { completedMissionKeys } from "./lib/missions";
import { useRatings } from "./lib/useRatings";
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
  // Opens on "what do you want to train?". A link to a skill opens the skill itself.
  const [tab, setTab] = useState<Tab>(link ? "train" : "areas");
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
  const [slide, setSlide] = useState<{ dir: -1 | 0 | 1; n: number }>({ dir: 0, n: 0 });
  useEffect(() => {
    if (slide.n > 0) slideIn(document.getElementById(TREE_PANEL_ID), slide.dir);
  }, [slide]);
  const [scrollTo, setScrollTo] = useState<ScrollRequest | null>(link ? { id: link.skillId } : null);
  const [pageId, setPageId] = useState<string | null>(link?.skillId ?? null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Stays mounted briefly after closing so the sheet can slide away.
  const sheetExit = useExitTransition(sheetOpen);
  const [playerLevelId, setPlayerLevelId] = useState<string | null>(() => loadPlayerLevel(tree));
  const hasLevels = (tree.playerLevels?.length ?? 0) > 0;
  // Not asked up front: a skill with a target offers "pick your level" when it needs one.
  const [pickerOpen, setPickerOpen] = useState(false);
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
  useEffect(() => {
    if (!hasLeaderboard && tab === "leaderboard") setTab("train");
  }, [hasLeaderboard, tab]);
  const [profileOpen, setProfileOpen] = useState(false);
  const cloud = useCloudSync({ tree, userId: auth.account?.id ?? null, progress, apply: applySaved, onMessage: showToast });
  const { card: playerCard, setCard: setPlayerCard } = useCard(auth.account?.id ?? null, cloud.status, showToast);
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
    setPickerOpen(false);
    if (needsPlacementTest(tree, playerLevelId, id)) {
      setPlacementId(id);
      return;
    }
    moveTo({ levelId: id, step: id === playerLevelId ? playerStep : 1 });
  }

  function chooseBranch(id: string | null) {
    setBranchId(id);
    saveActiveBranch(tree.id, id);
    const target = id === null ? null : branchFocusSkill(tree, id, done);
    if (target) setScrollTo({ id: target.id });
  }

  useEffect(() => {
    if (link) saveActiveTree(link.tree.id);
  }, [link]);

  const pageInHistory = useRef(false);
  const closingToTree = useRef(false);
  function openPage(id: string) {
    setSelectedId(id);
    setSheetOpen(false);
    setScrollTo({ id });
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

  useEffect(() => {
    const onPop = () => {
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
    planState.clearTicks();
    setTestOpen(false);
    setSelectedId(tree.skills[0].id);
    setBranchId(null);
    saveActiveBranch(tree.id, null);
    setSheetOpen(false);
    setPickerOpen(hasLevels);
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
  const { ratings, history: ratingHistory } = useRatings(tree, auth.account?.id ?? null, cloud.status, done, playerLevelId, playerStep, today, xp.mastery);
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
    setScrollTo,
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

  function trainScrollers(): HTMLElement[] {
    const train = trainRef.current;
    const tree = train?.querySelector<HTMLElement>(".tree-wrap");
    return [train, tree].filter((e): e is HTMLElement => !!e);
  }

  useEffect(() => {
    if (tab !== "train") return;
    trainScrollers().forEach((e, i) => (e.scrollTop = trainScroll.current[i] ?? e.scrollTop));
  }, [tab]);

  function continueSuggested() {
    if (!suggested) return;
    trainScroll.current = [];
    goTo("train");
    if (suggested.branch) chooseBranch(suggested.branch);
    else setScrollTo({ id: suggested.id });
    select(suggested.id);
  }

  function goTo(next: Tab) {
    if (next !== tab) {
      const content = document.querySelector<HTMLElement>(".content");
      content?.setAttribute("data-dir", TABS.indexOf(barTab(next)) >= TABS.indexOf(barTab(tab)) ? "next" : "back");
      if (!isPhone) leaveScreen(content);
    }
    if (tab === "train") trainScroll.current = trainScrollers().map((e) => e.scrollTop);
    if (next !== tab) dismissCelebration();
    setTab(next);
    setSheetOpen(false);
    if (pageId) {
      window.history.replaceState(window.history.state, "", withoutSkillParam(window.location.href));
      setPageId(null);
    }
  }

  function panel(beside: boolean) {
    const id = beside ? selectedId : pageId!;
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
        onClose={beside && isPhone ? () => closeSheet() : undefined}
        playerLevelName={playerRungName}
        target={targetFor(tree, skill, rung, language)}
        onChangeLevel={openPicker}
        lifts={lifts}
        timeLimit={timeLimit(tree, skill, rung)}
        results={results}
        levelId={playerLevelId}
        planAdded={planState.added.includes(id)}
        onTogglePlan={() => planState.toggleAdded(id)}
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
        onChange={goTo}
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
          {nextUp && <LevelUpBanner onYes={() => setTestOpen(true)} onLater={askLater} />}
          <Dashboard
            tree={tree}
            xp={xp}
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
            onOpenSkill={(s) => {
              if (s.branch) chooseBranch(s.branch);
              else setScrollTo({ id: s.id });
              select(s.id);
            }}
          />
          <main data-sheet-closing={sheetExit.closing || undefined}>
            {branchId ? (
              <SectionView tree={tree} done={done} branchId={branchId} selectedId={selectedId} tiers={tiers} celebration={celebration} showStart={done.size === 0} onSelect={select} scrollTo={scrollTo} />
            ) : (
              <SkillTree
                nextId={suggested?.id ?? null}
                tree={tree}
                done={done}
                selectedId={selectedId}
                onSelect={select}
                branchId={branchId}
                tiers={tiers}
                phone={isPhone}
                scrollTo={scrollTo}
                celebration={celebration}
              />
            )}
            {/* Not kept while Train is hidden, so a playing video stops. */}
            {tab === "train" && isPhone && sheetExit.mounted && !(pickerOpen || testOpen || placementId !== null) && (
              <div className="sheet-backdrop" aria-hidden="true" onClick={() => closeSheet()} />
            )}
            {tab === "train" && (!isPhone || sheetExit.mounted) && panel(true)}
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
            onSwitchTree={switchToTree}
            onSharePage={sharePage}
            continueSkill={done.size > 0 ? suggested : null}
            onContinue={continueSuggested}
            onOpenSkill={(id) => {
              goTo("train");
              openPage(id);
            }}
            onPickBranch={(id) => {
              // Forget Train's saved scroll: restoring it runs after SkillTree's scroll to the branch and would undo it.
              trainScroll.current = [];
              setSlide({ dir: slideDirection(tree, branchId, id), n: slide.n + 1 });
              goTo("train");
              chooseBranch(id);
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
            onBack={() => goTo("menu")}
            onEditProfile={() => setProfileOpen(true)}
            onSignIn={() => void auth.signInWithGoogle()}
            onMessage={showToast}
          />
        )}
        {tab === "menu" && <MenuScreen showLeaderboard={hasLeaderboard} onOpen={goTo} />}
        {tab === "career" && (
          <section className="screen">
            <div className="screen-head">
              <h1 className="screen-title">{t.career.career}</h1>
            </div>
            <CareerView tree={tree} done={done} practiceDays={practiceDays} today={today} sessions={sessions.sessions} results={results.results} playerLevelId={playerLevelId} xpEvents={xp.events} ratingHistory={ratingHistory ?? []} liftLog={lifts.log} />
          </section>
        )}
        {tab === "progress" && (
          <ProgressScreen
            tree={tree}
            xp={xp}
            ratings={hasLevels ? ratings : undefined}
            ratingHistory={ratingHistory}
            hasProgress={done.size > 0}
            card={playerCard}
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
            challenges={challengeCards(today, { practiceDays, sessions: sessions.sessions, passDays })}
            onShare={shareProgress}
            onPickLevel={hasLevels ? () => setPickerOpen(true) : undefined}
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
          onClose={() => setPickerOpen(false)}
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
      {celebration && <CelebrationBurst key={celebration.n} celebration={celebration} />}
      {sharing && <ShareDialog stats={sharing} onClose={() => setSharing(null)} />}
      {sharingCard && (
        <ShareDialog stats={sharingCard.stats} custom={sharingCard.custom} onClose={() => setSharingCard(null)} />
      )}
      <ToastView toast={toast} onGone={() => setToast(null)} />
    </div>
  );
}
