import { useEffect, useMemo, useRef, useState } from "react";
import { treesIn, upcomingTrees } from "./data";
import { activeBranch, activeTree, saveActiveBranch, saveActiveTree, switchTree, treeSummaries } from "./lib/activeTree";
import { Header } from "./components/Header";
import { SkillTree, type ScrollRequest } from "./components/SkillTree";
import { branchFocusSkill, revealTarget } from "./components/treeView";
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
import { clearCelebrated, heldKeys, loadCelebrated, markCelebrated, passCelebration } from "./lib/celebration";
import { LevelTestDialog } from "./components/LevelTestDialog";
import { PracticeBar, TrainedButton } from "./components/PracticeBar";
import { useToday } from "./components/useToday";
import { ShareDialog, type ShareCustom } from "./components/ShareDialog";
import { shareStats, type ShareStats } from "./components/shareImage";
import { albumPageStats, renderAlbumPageImage, renderStickerCardImage, stickerCardStats } from "./components/albumShareImage";
import { slideDirection, slideIn } from "./lib/areaSlide";
import { TREE_PANEL_ID } from "./components/treeView";
import { AreasScreen } from "./components/AreasScreen";
import { StrengthPanel } from "./components/StrengthPanel";
import { TabBar } from "./components/TabBar";
import { visibleTabs, type Tab } from "./components/tabs";
import { stageForTab } from "./components/tabs";
import { effectiveStage, loadShowAll, loadStageHigh, saveShowAll, saveStageHigh, stageFor, type Stage } from "./lib/stage";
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
  newlyUnlocked,
  nextRung,
  nextSkill,
  progressSummary,
  rungName,
  savePlayerLevel,
  savePlayerStep,
  saveProgress,
  targetFor,
  testTargets,
  timeLimit,
  type Rung,
} from "./lib/progress";
import {
  canPickLevel,
  needsPlacementTest,
  dayKey,
  daysThisWeek,
  levelUpDue,
  loadPracticeDays,
  loadStreakState,
  savePracticeDays,
  addTrainingDay,
  saveStreakState,
  streakWeeks,
  weekCanCount,
  weekNudge,
  weekOf,
  type StreakState,
} from "./lib/streak";
import { useLiftLog } from "./components/useLiftLog";
import { useResults } from "./components/useResults";
import { useSessions } from "./components/useSessions";
import { undoPass, withoutSkill } from "./components/undoPass";
import type { SavedProgress } from "./lib/cloud";
import { useCloudSync } from "./lib/useCloudSync";
import { useXp } from "./lib/useXp";
import { completedMissionKeys } from "./lib/missions";
import { useRatings } from "./lib/useRatings";
import { levelStepOf } from "./lib/ratings";
import { useCard } from "./lib/useCard";
import { cardShareStats, renderCardImage } from "./components/cardShareImage";
import { LeaderboardScreen } from "./components/LeaderboardScreen";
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
  const [pickerOpen, setPickerOpen] = useState(() => hasLevels && loadPlayerLevel(tree) === null);
  const pickerOpener = useRef<HTMLElement | null>(null);
  function openPicker() {
    pickerOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPickerOpen(true);
  }
  const [playerStep, setPlayerStep] = useState(() => loadPlayerStep(tree.id));
  const rung: Rung | null = playerLevelId ? { levelId: playerLevelId, step: playerStep } : null;
  const playerRungName = rungName(tree, rung);
  const [practiceDays, setPracticeDays] = useState(() => loadPracticeDays(tree.id));
  const [streakState, setStreakState] = useState(() => loadStreakState(tree.id));
  const [testOpen, setTestOpen] = useState(false);
  const [placementId, setPlacementId] = useState<string | null>(null);
  const [sharing, setSharing] = useState<ShareStats | null>(null);
  const [sharingCard, setSharingCard] = useState<{ stats: ShareStats; custom: ShareCustom } | null>(null);
  const today = useToday();
  const trainedToday = practiceDays.includes(today);
  const planState = usePlan(tree, done, playerLevelId, today);
  const nextUp = pickerOpen || testOpen || placementId ? null : levelUpDue(tree, rung, practiceDays, today, streakState);
  const nextForTest = levelUpDue(tree, rung, practiceDays, today, streakState);
  const testItems = testTargets(tree, nextForTest, language);
  const placementRung: Rung | null = placementId ? { levelId: placementId, step: 1 } : null;

  const progress: SavedProgress = useMemo(
    () => ({ done: [...done], playerLevel: playerLevelId, playerStep, practiceDays, streak: streakState, liftLog: lifts.log, results: results.results, sessions: sessions.sessions }),
    [done, playerLevelId, playerStep, practiceDays, streakState, lifts.log, results.results, sessions.sessions],
  );
  const leaderboard = useLeaderboardProfile(auth.account?.id ?? null);
  const hasLeaderboard = tree.id === LEADERBOARD_TREE;
  const accountId = auth.account?.id ?? null;
  const [showAll, setShowAll] = useState(() => loadShowAll(accountId));
  // Looked at once, on first render, so a new player's first pass or first plan entry cannot count as past activity.
  const [hadActivity, setHadActivity] = useState(
    () =>
      planState.added.length > 0 ||
      practiceDays.length > 0 ||
      streakState.since !== null ||
      sessions.sessions.length > 0 ||
      lifts.log.length > 0 ||
      results.results.length > 0,
  );
  const computedStage = stageFor(done.size, playerLevelId !== null, hadActivity);
  const [stageHigh, setStageHigh] = useState<Stage>(() => loadStageHigh(accountId));
  const stage = effectiveStage(computedStage, stageHigh, showAll);
  const tabs = visibleTabs(stage);
  const [freshTabs, setFreshTabs] = useState<Tab[]>([]);
  const stageAccount = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const first = stageAccount.current !== accountId;
    stageAccount.current = accountId;
    const stored = loadStageHigh(accountId);
    if (first) setShowAll(loadShowAll(accountId));
    const next = Math.max(stored, computedStage) as Stage;
    setStageHigh(next);
    if (next <= stored) return;
    saveStageHigh(next, accountId);
    if (first) return;
    const before = visibleTabs(stored);
    const added = visibleTabs(next).filter((x) => !before.includes(x));
    setFreshTabs((prev) => [...prev, ...added.filter((x) => !prev.includes(x))]);
  }, [computedStage, accountId]);
  useEffect(() => {
    if (!tabs.includes(tab)) setTab("train");
  }, [tabs, tab]);
  function chooseShowAll(on: boolean) {
    setShowAll(on);
    saveShowAll(on, accountId);
  }
  function reveal(tab: Tab) {
    const need = stageForTab(tab) as Stage;
    if (stage >= need) return;
    const next = Math.max(stageHigh, need) as Stage;
    setStageHigh(next);
    saveStageHigh(next, accountId);
  }
  const [boardOpen, setBoardOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  useEffect(() => {
    if (!hasLeaderboard) setBoardOpen(false);
  }, [hasLeaderboard]);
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
    if (p.practiceDays.length > 0 || p.streak.since !== null || (p.sessions?.length ?? 0) > 0 || (p.liftLog?.length ?? 0) > 0 || (p.results?.length ?? 0) > 0) {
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

  function shareSticker(id: string) {
    const card = stickerCardStats(tree, done, id, tiers, window.location.host);
    if (!card) return;
    setSharingCard({
      stats: shareStats(tree, done, playerRungName, streak, window.location.host),
      custom: {
        title: t.share.cardTitle,
        render: () => renderStickerCardImage(card),
        alt: t.share.cardAlt(card.card.name, card.branchName),
        text: t.share.cardText(card.card.name, card.branchName),
        fileName: "my-card.png",
      },
    });
  }

  function sharePage(branchId: string) {
    const page = albumPageStats(tree, done, branchId, tiers, window.location.host);
    if (!page) return;
    setSharingCard({
      stats: shareStats(tree, done, playerRungName, streak, window.location.host),
      custom: {
        title: t.share.pageTitle,
        render: () => renderAlbumPageImage(page),
        alt: t.share.pageAlt(page.branchName, page.done, page.slots.length),
        text: t.share.pageText(page.branchName, page.done, page.slots.length),
        fileName: "my-album-page.png",
      },
    });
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
  const doneRef = useRef(done);
  useEffect(() => {
    doneRef.current = done;
  }, [done]);

  function showToast(text: string, action?: ToastAction) {
    setToast({ id: ++toastCount.current, text, action });
  }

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
    const undoPass = { label: t.app.undo, accessibleLabel: t.app.undoPass(skill.name), run: () => undoPassed(id) };
    const message =
      after !== before ? t.app.newRank(after)
      : unlocked.length ? t.app.skillCompleteUnlocked(skill.name, unlocked.map((s) => s.name))
      : t.app.skillComplete(skill.name);
    showToast(party?.branch ? `${message} ${t.celebration.branchComplete(party.branch)}` : message, undoPass);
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

  function trainScrollers(): HTMLElement[] {
    const train = trainRef.current;
    const tree = train?.querySelector<HTMLElement>(".tree-wrap");
    return [train, tree].filter((e): e is HTMLElement => !!e);
  }

  useEffect(() => {
    if (tab !== "train") return;
    trainScrollers().forEach((e, i) => (e.scrollTop = trainScroll.current[i] ?? e.scrollTop));
  }, [tab]);

  const treeName = tree.shortName ?? tree.title;

  function goTo(next: Tab) {
    const list = tabs.includes(next) ? tabs : visibleTabs(Math.max(stage, stageForTab(next)));
    if (!list.includes(next)) return;
    reveal(next);
    setFreshTabs((prev) => prev.filter((x) => x !== next));
    if (next !== tab) {
      const content = document.querySelector<HTMLElement>(".content");
      content?.setAttribute("data-dir", list.indexOf(next) > list.indexOf(tab) ? "next" : "back");
      if (!isPhone) leaveScreen(content);
    }
    if (tab === "train") trainScroll.current = trainScrollers().map((e) => e.scrollTop);
    if (next !== tab) dismissCelebration();
    setTab(next);
    setBoardOpen(false);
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
        onTogglePlan={() => {
          if (!planState.added.includes(id)) reveal("plan");
          planState.toggleAdded(id);
        }}
        onCopyLink={copySkillLink}
        onOpenPage={beside ? openPage : undefined}
        onChallenge={challengeMate}
        hidden={beside && isPhone && (pickerOpen || testOpen || placementId !== null)}
      />
    );
  }

  return (
    <div className="app">
      <TabBar
        active={tab}
        tabs={tabs}
        fresh={freshTabs}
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
          <div className="switcher">
            <div className="area-row">
              <button type="button" className="area-pill" aria-label={t.areas.change(treeName)} onClick={() => goTo("areas")}>
                {treeName}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
              </button>
              <StrengthPanel trees={treeChoices} onSwitch={switchToTree} />
            </div>
          </div>
          {nextUp && <LevelUpBanner onYes={() => setTestOpen(true)} onLater={askLater} />}
          <Dashboard
            tree={tree}
            xp={xp}
            done={done}
            plan={planState.plan}
            ticks={planState.ticks}
            sessions={sessions.sessions}
            today={today}
            challengeContext={{ practiceDays, sessions: sessions.sessions, passDays }}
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
            onPickSkill={() => {
              goTo("train");
              if (!suggested) return;
              if (suggested.branch) chooseBranch(suggested.branch);
              else setScrollTo({ id: suggested.id });
              select(suggested.id);
            }}
          />
        )}
        {tab === "progress" && boardOpen && hasLeaderboard && (
          <LeaderboardScreen
            tree={tree}
            auth={auth}
            profile={leaderboard.profile}
            profileLoading={leaderboard.loading}
            profileError={leaderboard.error}
            onRetryProfile={leaderboard.retry}
            onBack={() => setBoardOpen(false)}
            onEditProfile={() => setProfileOpen(true)}
            onSignIn={() => void auth.signInWithGoogle()}
            onMessage={showToast}
          />
        )}
        {tab === "progress" && !(boardOpen && hasLeaderboard) && (
          <ProgressScreen
            tree={tree}
            xp={xp}
            ratings={hasLevels ? ratings : undefined}
            ratingHistory={ratingHistory}
            sessions={sessions.sessions}
            results={results.results}
            playerLevelId={playerLevelId}
            hasProgress={done.size > 0}
            card={playerCard}
            onCardChange={setPlayerCard}
            onShareCard={() => {
              const card = cardShareStats(tree, ratings, playerCard, playerRungName, window.location.host);
              setSharingCard({
                stats: shareStats(tree, done, playerRungName, streak, window.location.host),
                custom: {
                  title: t.playerCard.share,
                  render: () => renderCardImage(card),
                  alt: t.playerCard.shareAlt(card.overall),
                  text: t.playerCard.shareText(card.overall, card.title),
                  fileName: "my-player-card.png",
                },
              });
            }}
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
            onShare={() => setSharing(shareStats(tree, done, playerRungName, streak, window.location.host))}
            onPickLevel={hasLevels ? () => setPickerOpen(true) : undefined}
            onOpenLeaderboard={hasLeaderboard ? () => setBoardOpen(true) : undefined}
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
      {testOpen && nextForTest && (
        <LevelTestDialog
          nextName={rungName(tree, nextForTest) ?? ""}
          items={testItems}
          onPass={() => {
            setTestOpen(false);
            moveTo(nextForTest);
            markTrainedToday();
          }}
          onNotYet={askLater}
          onDismiss={() => setTestOpen(false)}
        />
      )}
      {placementRung && (
        <LevelTestDialog
          nextName={rungName(tree, placementRung) ?? ""}
          items={testTargets(tree, placementRung, language)}
          intro={t.levelTest.placementIntro(rungName(tree, placementRung) ?? "")}
          notYetLabel={t.levelTest.pickAnother}
          onPass={() => {
            setPlacementId(null);
            moveTo(placementRung);
            markTrainedToday();
          }}
          onNotYet={() => {
            setPlacementId(null);
            setPickerOpen(true);
          }}
          onDismiss={() => {
            setPlacementId(null);
            setPickerOpen(true);
          }}
        />
      )}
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
