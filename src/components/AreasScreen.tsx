import { useState } from "react";
import type { Tree } from "../types";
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
  onSwitchTree: (treeId: string) => Promise<void>;
  /** A card in the album was tapped. */
  onOpenSkill: (skillId: string) => void;
  onSharePage: (branchId: string) => void;
}

export function AreasScreen({ tree, done, tiers, trees, branchId, onSwitchTree, onOpenSkill, onSharePage }: Props) {
  const [page, setPage] = useState(tree.branches.some((b) => b.id === branchId) ? branchId! : (tree.branches[0]?.id ?? ALBUM_ENDS));
  return (
    <section className="screen areas-screen" aria-labelledby="areas-title">
      <div className="screen-head">
        <h1 className="screen-title" id="areas-title">{t.areas.title}</h1>
      </div>
      <p className="areas-hint">{t.areas.hint}</p>
      <TreeSwitch trees={trees} onSwitch={onSwitchTree} />
      <h2 className="areas-sub">{t.areas.branches(tree.shortName ?? tree.title)}</h2>
      <BranchTabs tree={tree} done={done} activeId={page} onChange={setPage} ends={ALBUM_ENDS} />
      <h2 className="areas-sub">{t.areas.album}</h2>
      <AlbumPage pageId={page} tree={tree} done={done} tiers={tiers} onOpenSkill={onOpenSkill} onSharePage={onSharePage} />
    </section>
  );
}
