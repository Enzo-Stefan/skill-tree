import type { Tree } from "../types";
import type { MasteryTier } from "../lib/xp";
import type { TreeSummary } from "../lib/activeTree";
import type { Skill } from "../types";
import { BranchTabs } from "./BranchTabs";
import { TreeSwitch } from "./TreeSwitch";
import { AlbumPage } from "./AlbumPage";
import { Disclosure } from "./Disclosure";
import { t } from "../i18n";

interface Props {
  tree: Tree;
  done: Set<string>;
  tiers?: Map<string, MasteryTier>;
  trees: TreeSummary[];
  branchId: string | null;
  onSwitchTree: (treeId: string) => Promise<void>;
  onPickBranch: (branchId: string | null) => void;
  /** A card in the album was tapped. */
  onOpenSkill: (skillId: string) => void;
  onSharePage: (branchId: string) => void;
  continueSkill?: Skill | null;
  onContinue?: () => void;
}

export function AreasScreen({ tree, done, tiers, trees, branchId, onSwitchTree, onPickBranch, onOpenSkill, onSharePage, continueSkill, onContinue }: Props) {
  return (
    <section className="screen areas-screen" aria-labelledby="areas-title">
      <div className="screen-head">
        <h1 className="screen-title" id="areas-title">{t.areas.title}</h1>
      </div>
      {continueSkill && onContinue && (
        <button type="button" className="btn primary areas-continue" onClick={onContinue}>
          {t.areas.continueTo(continueSkill.name)}
        </button>
      )}
      <p className="areas-hint">{t.areas.hint}</p>
      <TreeSwitch trees={trees} onSwitch={onSwitchTree} />
      <h2 className="areas-sub">{t.areas.branches(tree.shortName ?? tree.title)}</h2>
      <BranchTabs tree={tree} done={done} activeId={branchId} onChange={onPickBranch} />
      <Disclosure title={t.areas.album}>
        <AlbumPage tree={tree} done={done} tiers={tiers} onOpenSkill={onOpenSkill} onSharePage={onSharePage} />
      </Disclosure>
    </section>
  );
}
