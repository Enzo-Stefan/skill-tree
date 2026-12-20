import type { CSSProperties } from "react";
import type { Tree } from "../types";
import { skillState } from "../lib/progress";
import type { MasteryTier } from "../lib/xp";
import { StickerFace } from "./StickerFace";
import { skillStatus } from "./mastery";
import { t } from "../i18n";

interface Props {
  tree: Tree;
  done: Set<string>;
  tiers?: Map<string, MasteryTier>;
  onOpenSkill: (id: string) => void;
  onSharePage?: (branchId: string) => void;
  /** The one page shown: a branch id, or ALBUM_ENDS. Without it, every page. */
  pageId?: string;
}

export const ALBUM_ENDS = "ends";

/** The album: one page per branch, every skill a card in its slot. Passed skills are stuck in, the rest are outlines. */
export function AlbumPage({ tree, done, tiers, onOpenSkill, onSharePage, pageId }: Props) {
  const pages = [...tree.branches, { id: null, name: t.areas.albumEnds, color: "var(--fg-2)" }].filter((p) => pageId === undefined || (p.id ?? ALBUM_ENDS) === pageId);
  return (
    <div className="album">
      {pages.map((branch) => {
        const skills = tree.skills.filter((s) => s.branch === branch.id).sort((a, b) => b.row - a.row || a.x - b.x);
        if (skills.length === 0) return null;
        const passed = skills.filter((s) => done.has(s.id)).length;
        return (
          <section key={branch.id ?? "ends"} className="album-page" style={{ "--c": branch.color } as CSSProperties} aria-labelledby={`album-${branch.id ?? "ends"}`}>
            <h3 id={`album-${branch.id ?? "ends"}`} className="album-head">
              <span>{branch.name}</span>
              <span className="album-count">{t.tree.branchCount(passed, skills.length)}</span>
            </h3>
            <ul className="album-grid">
              {skills.map((s) => {
                const state = skillState(s, done);
                return (
                  <li key={s.id}>
                    <button type="button" className={`skill card ${state}`} onClick={() => onOpenSkill(s.id)} aria-label={t.tree.nodeLabel(s.name, skillStatus(tree, done, s, state, tiers?.get(s.id)), false)}>
                      <StickerFace state={state} number={tree.skills.indexOf(s) + 1} tier={tiers?.get(s.id)} open={<span className="card-open" />} />
                      <span className="skill-name">{s.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {onSharePage && branch.id !== null && passed > 0 && (
              <button type="button" className="btn album-share" onClick={() => onSharePage(branch.id)} aria-label={t.areas.sharePageNamed(branch.name)}>
                {t.areas.sharePage}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
