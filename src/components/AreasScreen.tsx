import type { Skill, Tree } from "../types";
import type { MasteryTier } from "../lib/xp";
import type { TreeSummary } from "../lib/activeTree";
import { BranchTabs } from "./BranchTabs";
import { TreeSwitch } from "./TreeSwitch";
import { AlbumPage, ALBUM_ENDS } from "./AlbumPage";
import { t } from "../i18n";

interface Props {
  tree: Tree;
  done: Set<string>;
  tiers?: Map<string, MasteryTier>;
  trees: TreeSummary[];
  branchId: string | null;
  /** The chip last tapped, kept by the parent so it survives leaving the tab. */
  page: string | null;
  onPageChange: (page: string) => void;
  /** A part chip was tapped: open that part in Train. */
  onPickBranch: (branchId: string) => void;
  onSwitchTree: (treeId: string) => Promise<void>;
  /** A card in the album was tapped. */
  onOpenSkill: (skillId: string) => void;
  onSharePage: (branchId: string) => void;
  continueSkill?: Skill | null;
  onContinue?: () => void;
}

export function AreasScreen({ tree, done, tiers, trees, branchId, page: savedPage, onPageChange, onPickBranch, onSwitchTree, onOpenSkill, onSharePage, continueSkill, onContinue }: Props) {
  const valid = (id: string | null): id is string => id === ALBUM_ENDS || tree.branches.some((b) => b.id === id);
  const page = valid(savedPage) ? savedPage : valid(branchId) ? branchId : (tree.branches[0]?.id ?? ALBUM_ENDS);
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
      <BranchTabs tree={tree} done={done} activeId={page} onChange={(id) => (id === ALBUM_ENDS ? onPageChange(id) : onPickBranch(id))} ends={ALBUM_ENDS} />
      <h2 className="areas-sub">{t.areas.album}</h2>
      <AlbumPage pageId={page} tree={tree} done={done} tiers={tiers} onOpenSkill={onOpenSkill} onSharePage={onSharePage} />
    </section>
  );
}
