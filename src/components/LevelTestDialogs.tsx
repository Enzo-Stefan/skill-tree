import { language, t } from "../i18n";
import { rungName, testTargets, type Rung } from "../lib/progress";
import type { Tree } from "../types";
import { LevelTestDialog } from "./LevelTestDialog";

interface LevelTestDialogsProps {
  tree: Tree;
  test: Rung | null;
  placement: Rung | null;
  onTestPass: (rung: Rung) => void;
  onTestNotYet: () => void;
  onTestDismiss: () => void;
  onPlacementPass: (rung: Rung) => void;
  onPlacementBack: () => void;
}

export function LevelTestDialogs({ tree, test, placement, onTestPass, onTestNotYet, onTestDismiss, onPlacementPass, onPlacementBack }: LevelTestDialogsProps) {
  return (
    <>
      {test && (
        <LevelTestDialog
          nextName={rungName(tree, test) ?? ""}
          items={testTargets(tree, test, language)}
          onPass={() => onTestPass(test)}
          onNotYet={onTestNotYet}
          onDismiss={onTestDismiss}
        />
      )}
      {placement && (
        <LevelTestDialog
          nextName={rungName(tree, placement) ?? ""}
          items={testTargets(tree, placement, language)}
          intro={t.levelTest.placementIntro(rungName(tree, placement) ?? "")}
          notYetLabel={t.levelTest.pickAnother}
          onPass={() => onPlacementPass(placement)}
          onNotYet={onPlacementBack}
          onDismiss={onPlacementBack}
        />
      )}
    </>
  );
}
