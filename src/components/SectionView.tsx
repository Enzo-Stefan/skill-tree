import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Skill, Tree } from "../types";
import { skillState } from "../lib/progress";
import type { MasteryTier } from "../lib/xp";
import { inUnlockOrder } from "./nextUp";
import { skillStatus } from "./mastery";
import { SkillItem, type ScrollRequest } from "./SkillTree";
import { celebrationEffects } from "./celebrationEffects";
import type { Celebration } from "../lib/celebration";
import { TREE_PANEL_ID } from "./treeView";
import { t } from "../i18n";

interface Props {
  tree: Tree;
  done: Set<string>;
  branchId: string;
  selectedId: string;
  tiers?: Map<string, MasteryTier>;
  celebration?: Celebration | null;
  showStart?: boolean;
  scrollTo?: ScrollRequest | null;
  onSelect: (id: string) => void;
}

export function SectionView({ tree, done, branchId, selectedId, tiers, celebration = null, showStart = true, scrollTo = null, onSelect }: Props) {
  const [showLocked, setShowLocked] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const effects = celebrationEffects(celebration);

  useEffect(() => {
    if (!scrollTo) return;
    const frame = requestAnimationFrame(() => {
      const row = rootRef.current?.querySelector<HTMLElement>(`[data-skill-id="${CSS.escape(scrollTo.id)}"]`);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      row?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollTo]);
  const branch = tree.branches.find((b) => b.id === branchId);
  if (!branch) return null;

  const skills = inUnlockOrder(tree.skills.filter((s) => s.branch === branchId));
  const stateOf = (s: Skill) => skillState(s, done);
  const available = skills.filter((s) => stateOf(s) === "available");
  const next = available[0] ?? inUnlockOrder(tree.skills.filter((s) => s.branch === null && s.requires.length === 0)).find((s) => stateOf(s) === "available") ?? null;
  const rest = skills.filter((s) => s.id !== next?.id && stateOf(s) !== "locked");
  const locked = skills.filter((s) => stateOf(s) === "locked");
  const passed = skills.filter((s) => stateOf(s) === "done").length;

  const item = (s: Skill, isNext: boolean) => {
    const state = stateOf(s);
    const tier = tiers?.get(s.id);
    return (
      <SkillItem
        skill={s}
        state={state}
        layout="row"
        color={branch.color}
        selected={s.id === selectedId}
        next={isNext}
        effect={effects.get(s.id)}
        tier={tier}
        number={tree.skills.indexOf(s) + 1}
        sub={skillStatus(tree, done, s, state, tier)}
        onSelect={onSelect}
      />
    );
  };

  return (
    <div ref={rootRef} className="tree-wrap section-view" id={TREE_PANEL_ID} role="tabpanel" aria-label={branch.name} style={{ "--c": branch.color } as CSSProperties}>
      <div className="branch-head">
        <h3>
          <span className="branch-dot" aria-hidden="true" />
          {branch.name}
        </h3>
        <p className="branch-count">{t.tree.branchCount(passed, skills.length)}</p>
      </div>
      {next && (
        <div className="section-next">
          {item(next, true)}
          {showStart && (
            <button type="button" className="btn primary section-start" onClick={() => onSelect(next.id)}>
              {t.tree.startSkill}
            </button>
          )}
        </div>
      )}
      <ol className="section-list">
        {rest.map((s) => (
          <li key={s.id} className={`skill-li ${stateOf(s)}`}>
            {item(s, false)}
          </li>
        ))}
      </ol>
      {locked.length > 0 && (
        <>
          <button type="button" className="btn section-see-all" aria-expanded={showLocked} onClick={() => setShowLocked((open) => !open)}>
            {showLocked ? t.tree.hideLocked : t.tree.seeAll}
          </button>
          {showLocked && (
            <ol className="section-list">
              {locked.map((s) => (
                <li key={s.id} className="skill-li locked">
                  {item(s, false)}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
