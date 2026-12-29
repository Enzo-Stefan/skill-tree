import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Tree } from "../types";
import { completedDependents, skillState } from "../lib/progress";
import { SkillVideo } from "./SkillVideo";
import { LiftLogBlock } from "./LiftLogBlock";
import { TestMode, type TestRuns } from "./TestMode";
import { RoutineBlock } from "./RoutineBlock";
import { isRunnable } from "./testRun";
import { needsTest } from "../lib/testGate";
import type { NextTier } from "../lib/mastery";
import { levelStepName } from "../lib/ratings";
import type { LiftLog } from "./useLiftLog";
import type { Results } from "./useResults";
import { bestResult, resultDirection } from "../lib/results";
import { t } from "../i18n";
import { useSheet } from "./useSheet";

interface Props {
  tree: Tree;
  done: Set<string>;
  skillId: string;
  onComplete: (id: string) => void;
  onUndo: (id: string) => void;
  onShareCard?: (id: string) => void;
  onRetest?: (id: string) => void;
  nextTier?: NextTier | null;
  levelStep?: number;
  atTopStep?: boolean;
  playerLevelName: string | null;
  target: string | null;
  /** Left out while the account is loading, so no level is offered before it is known. */
  onChangeLevel?: () => void;
  onClose?: () => void;
  testRuns?: TestRuns;
  lifts?: LiftLog;
  timeLimit?: number | null;
  results?: Results;
  levelId?: string | null;
  planAdded?: boolean;
  onTogglePlan?: () => void;
  onCopyLink?: (id: string) => void;
  onOpenPage?: (id: string) => void;
  /** Opens another skill, from the names a locked skill is waiting on. */
  onOpenSkill?: (id: string) => void;
  onChallenge?: (skillId: string) => void;
  hidden?: boolean;
  passSecondary?: boolean;
}

export function SkillPanel({
  tree,
  done,
  skillId,
  onComplete,
  onUndo,
  onShareCard,
  onRetest,
  nextTier = null,
  levelStep = 0,
  atTopStep = false,
  onClose,
  testRuns,
  playerLevelName,
  target,
  onChangeLevel,
  lifts,
  timeLimit = null,
  results,
  levelId = null,
  planAdded = false,
  onTogglePlan,
  onCopyLink,
  onOpenPage,
  onOpenSkill,
  onChallenge,
  hidden = false,
  passSecondary = false,
}: Props) {
  const skill = tree.skills.find((s) => s.id === skillId)!;
  const heading = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const headingId = `skill-${skill.id}-title`;
  const isSheet = Boolean(onClose);
  // An account change brings new kept runs, which closes a test opened before it.
  const [test, setTest] = useState<{ skill: string; runs?: TestRuns } | null>(null);
  const testFor = test && test.runs === testRuns ? test.skill : null;
  const setTestFor = (id: string | null) => setTest(id === null ? null : { skill: id, runs: testRuns });
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const sheet = useSheet(isSheet, skill.id, sheetRef, mainRef, () => onCloseRef.current?.());

  useEffect(() => {
    if (isSheet) heading.current?.focus({ preventScroll: true });
  }, [isSheet, skillId]);

  useEffect(() => {
    if (!isSheet || hidden) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".overlay")) onCloseRef.current?.();
      // The sheet covers the screen behind it, so Tab stays inside while nothing else is on top.
      if (e.key === "Tab" && !document.querySelector(".overlay, .dialog, [data-sheet-closing]")) keepTabInside(e, sheetRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSheet, hidden]);

  const state = skillState(skill, done);
  const branch = tree.branches.find((b) => b.id === skill.branch);
  const color = branch?.color ?? "var(--fg-2)";
  const label = branch?.name ?? (skill.requires.length === 0 ? t.panel.startHere : t.panel.finalSkill);
  const missing = skill.requires.filter((r) => !done.has(r)).flatMap((r) => tree.skills.filter((s) => s.id === r));
  const dependents = completedDependents(tree, done, skill.id);
  const keepsTimes = results && skill.check?.kind === "time" && resultDirection(tree, skill) !== null ? results : undefined;
  const best = keepsTimes ? bestResult(tree, keepsTimes.results, skill.id) : null;
  const query = encodeURIComponent(t.panel.youtubeSearch(tree.id, skill.name));
  const retestable = state === "done" && Boolean(onRetest) && isRunnable(skill.check);
  const heldAtTop = retestable && atTopStep;
  const timeOnly = heldAtTop && Boolean(keepsTimes) && skill.check?.kind === "time" && !skill.check.perSide;
  const runnable = isRunnable(skill.check) && state !== "locked" && (!heldAtTop || timeOnly);
  const testOnly = needsTest(skill) && isRunnable(skill.check);
  const nextTierLevel = retestable && nextTier ? levelStepName(tree, nextTier.step) : null;
  const touch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

  // Passing or undoing from the panel ends any test run left unfinished.
  const passOrUndoSkill = (change: (id: string) => void) => {
    testRuns?.delete(skill.id);
    change(skill.id);
  };

  const headline = (
    <>
      <h2 id={headingId} ref={heading} tabIndex={-1}>
        {skill.name}
      </h2>
      <span className={`status ${state}`}>{t.panel.status[state]}</span>
      {state === "locked" &&
        (onOpenSkill ? (
          <div className="finish-first">
            <p className="hint">{t.panel.finishFirstLabel}</p>
            {missing.map((s) => (
              <button key={s.id} className="btn" type="button" onClick={() => {
                  onOpenSkill(s.id);
                  // The button goes away with the locked skill, so focus moves to the name of the one opened.
                  heading.current?.focus({ preventScroll: true });
                }}>
                {s.name}
              </button>
            ))}
          </div>
        ) : (
          <p className="hint">{t.panel.finishFirst(missing.map((s) => s.name))}</p>
        ))}
      {onOpenPage && (
        <button className="link-btn" type="button" onClick={() => onOpenPage(skill.id)}>
          {t.panel.openPage}
        </button>
      )}
    </>
  );
  const drill = (
    <div className="block drill">
      <h3>{t.panel.drill}</h3>
      <p>{skill.drill}</p>
      {skill.video && <SkillVideo key={skill.id} link={skill.video} title={skill.name} />}
    </div>
  );
  // Taking the test is the main action; "I passed the test" is for a player who already did it elsewhere.
  const testLeads = state === "available" && runnable && !passSecondary;
  const startTest = runnable && (
    <button className={testLeads ? "btn primary" : "btn"} type="button" onClick={() => setTestFor(skill.id)}>
      {timeOnly ? t.testMode.timeAgain : t.testMode.open}
    </button>
  );
  const testBlock = (
    <div className="block test">
      <h3>{t.panel.test}</h3>
      <p>{skill.test}</p>
      {skill.targets &&
        (target && playerLevelName ? (
          <p className="target">
            <span className="target-label">{t.panel.target(playerLevelName)}</span>
            <strong>{target}</strong>
            <button className="link-btn" type="button" onClick={onChangeLevel}>
              {t.panel.changeLevel}
            </button>
          </p>
        ) : onChangeLevel && (
          <button className="link-btn" type="button" onClick={onChangeLevel}>
            {t.panel.pickLevelForTarget}
          </button>
        ))}
      {best && (
        <p className="lift-best">
          {t.testMode.bestTime} <strong>{t.testMode.seconds(best.value)}</strong>{" "}
          <span className="lift-date">{t.lifts.on(best.date)}</span>
        </p>
      )}
      {/* On laptops Start test stays inside the test; on phones it comes first in the actions under it. */}
      {!isSheet && runnable && (
        <div className="test-open">
          {startTest}
          <span className="hint">{t.testMode.openHint}</span>
        </div>
      )}
    </div>
  );
  const passOrUndo = (
    <>
      {isSheet && startTest}
      {state === "available" && !testOnly && (
        <button className={passSecondary || testLeads ? "btn" : "btn primary"} type="button" onClick={() => passOrUndoSkill(onComplete)}>
          {t.panel.passed}
        </button>
      )}
      {state === "available" && testOnly && <p className="hint">{t.panel.testRequired}</p>}
      {state === "done" && skill.branch && onShareCard && (
        <button className="btn" type="button" onClick={() => onShareCard(skill.id)}>
          {t.panel.shareCard}
        </button>
      )}
      {state === "done" &&
        (dependents.length ? (
          <p className="hint">{t.panel.undoFirst(dependents.map((d) => d.name))}</p>
        ) : (
          <button className="btn" type="button" onClick={() => passOrUndoSkill(onUndo)}>
            {t.panel.undo}
          </button>
        ))}
      {isSheet && runnable && <p className="hint panel-actions-hint">{t.testMode.openHint}</p>}
      {nextTier && nextTierLevel && (
        <p className="hint panel-actions-hint">
          {levelStep >= nextTier.step ? t.panel.tierNow[nextTier.tier] : t.panel.tierLater[nextTier.tier](nextTierLevel)}
        </p>
      )}
      {heldAtTop && <p className="hint panel-actions-hint">{t.panel.tierTop}</p>}
    </>
  );
  const rest = (
    <>
      {skill.logWeight && lifts && state !== "locked" && <LiftLogBlock key={skill.id} skillId={skill.id} lifts={lifts} />}
      {skill.routine && onTogglePlan && (
        <RoutineBlock
          routine={skill.routine}
          levelId={levelId}
          inPlanAlready={state === "available"}
          canPlan={state !== "done"}
          added={planAdded}
          onToggleAdd={onTogglePlan}
        />
      )}
      <div className="block">
        <h3>{t.panel.tip}</h3>
        <p>{skill.tip}</p>
      </div>
      {!skill.video && (
        <a className="yt" href={`https://www.youtube.com/results?search_query=${query}`} target="_blank" rel="noopener">
          {t.panel.watchYoutube}
        </a>
      )}
      {onCopyLink && (
        <button className="btn" type="button" onClick={() => onCopyLink(skill.id)}>
          {t.panel.copyLink}
        </button>
      )}
    </>
  );

  return (
    <aside
      ref={sheetRef}
      className={`panel${isSheet ? " sheet" : ""}${sheet.expanded ? " full" : ""}`}
      aria-labelledby={headingId}
      hidden={hidden}
      style={sheet.style}
      onScroll={sheet.onScroll}
    >
      {isSheet ? (
        <>
          {/* Half height ends below this part: the name, the test and its buttons. */}
          <div className="panel-main" ref={mainRef}>
            <div className="sheet-handle" {...sheet.handleProps}>
              <button
                className="sheet-grabber"
                type="button"
                aria-expanded={sheet.expanded}
                aria-label={sheet.expanded ? t.panel.showLess : t.panel.showAll}
                onClick={() => sheet.setExpanded(!sheet.expanded)}
              />
              <div className="panel-top">
                <span className="chip" style={{ "--c": color } as CSSProperties}>
                  {label}
                </span>
                <button className="close" type="button" onClick={onClose} aria-label={t.panel.closeLabel}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
            </div>
            {headline}
            {testBlock}
            {state !== "locked" && <div className="panel-actions">{passOrUndo}</div>}
            {!sheet.expanded && (
              <button className="sheet-more" type="button" aria-expanded={false} onClick={() => sheet.setExpanded(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m18 15-6-6-6 6" />
                </svg>
                {t.panel.showMore(Boolean(skill.video), touch)}
              </button>
            )}
          </div>
          {/* Below the half height. Tabbing or a screen reader landing here opens the sheet to full height. */}
          <div className="panel-rest" onFocus={() => !sheet.expanded && sheet.setExpanded(true)}>
            {drill}
            {rest}
          </div>
        </>
      ) : (
        <div className="panel-main">
          <div className="panel-top">
            <span className="chip" style={{ "--c": color } as CSSProperties}>
              {label}
            </span>
          </div>
          {headline}
          {/* The test and both ways to pass it stay together, above the drill and its video. */}
          {testBlock}
          {state !== "locked" && <div className="panel-actions">{passOrUndo}</div>}
          {drill}
          {rest}
        </div>
      )}

      {testFor === skill.id && isRunnable(skill.check) && (
        <TestMode
          key={skill.id}
          skill={skill}
          check={skill.check}
          limit={timeLimit}
          canPass={state === "available" || (state === "done" && Boolean(onRetest) && !heldAtTop)}
          onPassed={() => {
            setTestFor(null);
            if (state === "done") onRetest?.(skill.id);
            else onComplete(skill.id);
          }}
          onClose={() => setTestFor(null)}
          results={keepsTimes}
          onChallenge={onChallenge}
          kept={testRuns}
          runFor={`${state}:${levelStep}`}
        />
      )}
    </aside>
  );
}

const FOCUSABLE = "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, iframe";

/** Tab goes round the sheet and, when one is showing, the toast, whose Undo would otherwise be out of reach. */
function keepTabInside(e: KeyboardEvent, box: HTMLElement | null) {
  if (!box) return;
  const inside = (el: Element) => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((f) => f.checkVisibility?.() ?? true);
  const sheet = inside(box);
  const toast = [...document.querySelectorAll(".toast")].flatMap(inside);
  const groups = [sheet, toast].filter((g) => g.length > 0);
  const active = document.activeElement as HTMLElement;
  // A button that removes itself leaves focus on the page; the browser's own Tab carries on from that spot.
  if (active === document.body) return;
  const at = groups.findIndex((g) => g.includes(active));
  if (at === -1 && box.contains(active) && active !== box) return;
  const step = e.shiftKey ? -1 : 1;
  const group = groups[at];
  if (group && active !== group[e.shiftKey ? 0 : group.length - 1]) return;
  const next = groups[at === -1 ? 0 : (at + step + groups.length) % groups.length];
  const target = next?.[e.shiftKey ? next.length - 1 : 0];
  if (!target) return;
  e.preventDefault();
  target.focus();
}
