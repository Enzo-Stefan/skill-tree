import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Skill, Tree } from "../types";
import type { TreeSummary } from "../lib/activeTree";
import type { Celebration } from "../lib/celebration";
import type { MasteryTier } from "../lib/xp";
import { skillState } from "../lib/progress";
import { skillStatus } from "./mastery";
import { inUnlockOrder } from "./nextUp";
import { celebrationEffects } from "./treeView";
import { SkillItem } from "./SkillTree";
import type { TrainNav } from "./trainNav";
import { t } from "../i18n";
import "../chooser.css";

interface Props {
  tree: Tree;
  trees: TreeSummary[];
  done: Set<string>;
  tiers: Map<string, MasteryTier>;
  /** null is the first step. */
  nav: TrainNav | null;
  suggested: Skill | null;
  celebration: Celebration | null;
  /** The area being opened while the app reloads into it. */
  switching: string | null;
  onPickArea: (treeId: string) => void;
  onPickPart: (branchId: string) => void;
  onBack: () => void;
  onOpenSkill: (skillId: string) => void;
}

export function TrainChooser({ tree, trees, done, tiers, nav, suggested, celebration, switching, onPickArea, onPickPart, onBack, onOpenSkill }: Props) {
  const branch = tree.branches.find((b) => b.id === nav?.branch) ?? null;
  const step = !nav ? "areas" : branch ? branch.id : "parts";
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const [allFor, setAllFor] = useState<string | null>(null);
  const seeAll = allFor === step;

  // A new step starts at its top, with focus on its question. Not on first load.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    setAllFor(null);
    for (const area of [heading.current?.closest(".train"), heading.current?.closest(".train-col")]) {
      if (area) area.scrollTop = 0;
    }
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const effects = celebrationEffects(celebration);
  const row = (s: Skill) => {
    const state = skillState(s, done);
    const tier = tiers.get(s.id);
    const color = tree.branches.find((b) => b.id === s.branch)?.color ?? "var(--fg-2)";
    return (
      <li key={s.id} className={`skill-li ${state}`} style={{ "--c": color } as CSSProperties}>
        <SkillItem
          skill={s}
          state={state}
          layout="row"
          color={color}
          selected={false}
          next={s.id === suggested?.id}
          effect={effects.get(s.id)}
          tier={tier}
          number={tree.skills.indexOf(s) + 1}
          sub={skillStatus(tree, done, s, state, tier)}
          onSelect={onOpenSkill}
        />
      </li>
    );
  };

  const title = (text: string) => (
    <h2 className="chooser-title" ref={heading} tabIndex={-1}>
      {text}
    </h2>
  );
  const back = (label: string) => (
    <button type="button" className="btn chooser-back" onClick={onBack}>
      {label}
    </button>
  );

  if (!nav) {
    return (
      <section className="chooser">
        {done.size > 0 && suggested && (
          <button type="button" className="btn primary chooser-continue" data-skill-id={suggested.id} onClick={() => onOpenSkill(suggested.id)}>
            {t.chooser.continue(suggested.name)}
          </button>
        )}
        {title(t.chooser.areaTitle)}
        <ul className="chooser-list">
          {trees
            .filter((a) => !a.soon)
            .map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  className="card chooser-card area"
                  aria-busy={switching === a.id}
                  aria-disabled={switching !== null || undefined}
                  onClick={() => switching === null && onPickArea(a.id)}
                >
                  <span className="chooser-name">{a.shortName}</span>
                  <span className="chooser-count">{t.tree.branchCount(a.done, a.total)}</span>
                </button>
              </li>
            ))}
        </ul>
      </section>
    );
  }

  if (!branch) {
    // The final skill belongs to no part, so it is listed here once it opens.
    const finals = tree.skills.filter((s) => s.branch === null && s.requires.length > 0 && skillState(s, done) !== "locked");
    return (
      <section className="chooser">
        {back(t.chooser.backToAreas)}
        {title(t.chooser.partTitle)}
        <ul className="chooser-list">
          {tree.branches.map((b) => {
            const skills = tree.skills.filter((s) => s.branch === b.id);
            return (
              <li key={b.id}>
                <button type="button" className="card chooser-card" style={{ "--c": b.color } as CSSProperties} onClick={() => onPickPart(b.id)}>
                  <span className="branch-dot" aria-hidden="true" />
                  <span className="chooser-name">{b.name}</span>
                  <span className="chooser-count">{t.tree.branchCount(skills.filter((s) => done.has(s.id)).length, skills.length)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {finals.length > 0 && <ol className="skill-list">{finals.map(row)}</ol>}
      </section>
    );
  }

  // The shared start skill blocks every part until it is passed, so each part shows it until then.
  const skills = inUnlockOrder(tree.skills.filter((s) => s.branch === branch.id || (s.branch === null && s.requires.length === 0)));
  const open = skills.filter((s) => (s.branch === null ? !done.has(s.id) : skillState(s, done) !== "locked"));
  // "See all" only adds to the end, so what was already on screen stays where it is.
  const first = [...open.filter((s) => !done.has(s.id)), ...open.filter((s) => done.has(s.id))];
  const shown = seeAll ? [...first, ...skills.filter((s) => !first.includes(s))] : first;
  return (
    <section className="chooser" aria-label={branch.name}>
      {back(t.chooser.backToParts)}
      {title(branch.name)}
      <ol className="skill-list">{shown.map(row)}</ol>
      {skills.some((s) => skillState(s, done) === "locked") && (
        <button type="button" className="btn" onClick={() => setAllFor(seeAll ? null : step)}>
          {seeAll ? t.chooser.showFewer : t.chooser.seeAll}
        </button>
      )}
    </section>
  );
}
