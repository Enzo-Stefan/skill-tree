import type { ComponentProps } from "react";
import type { Tree } from "../types";
import type { useAuth } from "../auth/useAuth";
import type { useLeaderboardProfile } from "../lib/useLeaderboardProfile";
import type { useShareFlow } from "./useShareFlow";
import type { Rung } from "../lib/progress";
import { canPickLevel } from "../lib/streak";
import type { ActiveCelebration } from "./useCelebration";
import { saveWelcomeSkipped } from "../lib/welcome";
import { t } from "../i18n";
import { SignInDialog } from "./SignInDialog";
import { LevelPicker } from "./LevelPicker";
import { LevelTestDialogs } from "./LevelTestDialogs";
import { LeaderboardProfileDialog } from "./LeaderboardProfileDialog";
import { Tutorial } from "./Tutorial";
import { useScreenTour } from "./useScreenTour";
import { CelebrationBurst } from "./CelebrationBurst";
import { ShareDialog } from "./ShareDialog";

type Share = ReturnType<typeof useShareFlow>;

interface Props {
  tree: Tree;
  auth: Pick<ReturnType<typeof useAuth>, "loading" | "signInWithGoogle">;
  welcomeOpen: boolean;
  setWelcomeHidden: (hidden: boolean) => void;
  setWelcomeSkipped: (skipped: boolean) => void;
  pickerOpen: boolean;
  setPickerOpen: (open: boolean) => void;
  playerLevelId: string | null;
  pickLevel: (id: string) => void;
  answeredLevel: () => void;
  pickerOpener: { current: HTMLElement | null };
  testOpen: boolean;
  setTestOpen: (open: boolean) => void;
  nextForTest: ComponentProps<typeof LevelTestDialogs>["test"];
  placementRung: ComponentProps<typeof LevelTestDialogs>["placement"];
  setPlacementId: (id: string | null) => void;
  moveTo: (rung: Rung) => void;
  markTrainedToday: () => void;
  askLater: () => void;
  profileOpen: boolean;
  setProfileOpen: (open: boolean) => void;
  leaderboard: ReturnType<typeof useLeaderboardProfile>;
  showToast: (text: string) => void;
  tourStep: number | null;
  setTourStep: (step: number | null) => void;
  /** The screen on show, for its first-visit tip. */
  tab: string;
  celebration: ActiveCelebration | null;
  sharing: Share["sharing"];
  setSharing: Share["setSharing"];
  sharingCard: Share["sharingCard"];
  setSharingCard: Share["setSharingCard"];
}

export function AppDialogs({
  tree, auth, welcomeOpen, setWelcomeHidden, setWelcomeSkipped, pickerOpen, setPickerOpen, playerLevelId, pickLevel, answeredLevel, pickerOpener,
  testOpen, setTestOpen, nextForTest, placementRung, setPlacementId, moveTo, markTrainedToday, askLater, profileOpen, setProfileOpen, leaderboard,
  showToast, tourStep, setTourStep, tab, celebration, sharing, setSharing, sharingCard, setSharingCard,
}: Props) {
  const screenTour = useScreenTour(
    tab,
    tourStep !== null || welcomeOpen || pickerOpen || testOpen || placementRung !== null || profileOpen || sharing !== null || sharingCard !== null
      || auth.loading || (tab === "leaderboard" && leaderboard.loading),
  );

  function endTour() {
    setTourStep(null);
    // After the chooser has gone back to where it was.
    window.setTimeout(() => document.querySelector<HTMLElement>(".chooser-title")?.focus({ preventScroll: true }));
  }

  return (
    <>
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
      {profileOpen && !leaderboard.loading && !leaderboard.error && (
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
      {screenTour && <Tutorial key={screenTour.tab} steps={screenTour.steps} step={screenTour.step} onStep={screenTour.setStep} onClose={screenTour.close} />}
      {celebration && <CelebrationBurst key={celebration.n} celebration={celebration} />}
      {sharing && <ShareDialog stats={sharing} onClose={() => setSharing(null)} />}
      {sharingCard && (
        <ShareDialog stats={sharingCard.stats} custom={sharingCard.custom} onClose={() => setSharingCard(null)} />
      )}
    </>
  );
}
