import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Skill } from "../types";
import { showChallengeButton } from "../lib/challenge";
import {
  canUndo,
  elapsed,
  formatClock,
  needsStart,
  remaining,
  resumeRun,
  runCount,
  runReducer,
  runResult,
  sideCount,
  startRun,
  timedTries,
  type Phase,
  type RunState,
  type RunnableCheck,
} from "./testRun";
import type { Results, SavedResult } from "./useResults";
import { useModalFocus } from "./useModalFocus";
import { TimerLine } from "./TimerLine";
import { lineState } from "./lineState";
import { language, t } from "../i18n";

interface Props {
  skill: Skill;
  check: RunnableCheck;
  limit: number | null;
  canPass: boolean;
  onPassed: () => void;
  onClose: () => void;
  results?: Results;
  onChallenge?: (skillId: string) => void;
  /** Where an unfinished test waits if the screen under it goes away, such as on the phone's Back. */
  kept?: TestRuns;
  /** What the run counts towards, such as the level step. A kept run is only taken up again for the same. */
  runFor?: string;
}

export type TestRuns = Map<string, { run: RunState; runFor: string }>;

const TICK_MS = 100;

export function TestMode({ skill, check, limit, canPass, onPassed, onClose, results, onChallenge, kept, runFor = "" }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(true);
  const [startedFor] = useState(runFor);
  const [state, dispatch] = useReducer(runReducer, null, () => {
    const left = kept?.get(skill.id);
    return left && left.runFor === runFor && left.run.check === check && left.run.limit === limit ? resumeRun(left.run) : startRun(check, limit);
  });
  const [now, setNow] = useState(() => Date.now());
  const running = state.phase === "running";
  const busy = running && state.startedAt !== null;
  const [saved, setSaved] = useState<SavedResult | null>(null);
  useEffect(() => {
    // A run with a result is not kept, or a later retest would open already passed.
    if (isUntouched(state) || isOver(state) || saved) kept?.delete(skill.id);
    else kept?.set(skill.id, { run: state, runFor: startedFor });
  }, [kept, skill.id, state, saved, startedFor]);
  // Closing on purpose drops the count; anything else that takes the test away keeps it.
  const close = () => {
    kept?.delete(skill.id);
    onClose();
  };
  const safeClose = () => {
    if (isUntouched(state)) close();
  };
  useModalFocus(dialog, safeClose, restoreFocus);
  const [confirming, setConfirming] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  useWakeLock();

  useEffect(() => {
    if (state.startedAt === null) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      dispatch({ type: "tick", now: at });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [state.startedAt]);

  const lastPhase = useRef<Phase>(state.phase);
  useEffect(() => {
    if (state.phase !== lastPhase.current && ["passed", "failed", "sideDone", "finished"].includes(state.phase)) {
      navigator.vibrate?.(state.phase === "passed" ? [120, 80, 120] : 200);
    }
    lastPhase.current = state.phase;
  }, [state.phase]);

  const lastHits = useRef(state.hits);
  useEffect(() => {
    if (state.hits > lastHits.current && state.phase === "ready") navigator.vibrate?.(80);
    lastHits.current = state.hits;
  }, [state.hits, state.phase]);

  const clockStart = useRef<number | null>(null);
  const [stoppedAfter, setStoppedAfter] = useState(0);
  useLayoutEffect(() => {
    if (state.startedAt !== null) clockStart.current = state.startedAt;
    else if (clockStart.current !== null) {
      setStoppedAfter((Date.now() - clockStart.current) / 1000);
      clockStart.current = null;
    }
  }, [state.startedAt]);
  const line = lineState(state, now, stoppedAfter);

  const toSave = results ? runResult(state) : null;
  // Closing drops the run, so ask first while there is something to lose: taps, a finished side,
  // a pass not yet marked, or a time not yet saved.
  const unsaved = toSave !== null && !saved;
  const over = state.phase === "failed" || state.phase === "finished" || (state.phase === "passed" && !canPass);
  const worthKeeping = !isUntouched(state) && (!over || unsaved);
  // Or the question would come back by itself with the next tap.
  // Starting the clock answers it too: Close is off while the clock runs.
  if (confirming && (busy || !worthKeeping)) setConfirming(false);
  function saveTime() {
    if (toSave === null || !results) return;
    setSaved(results.add(skill.id, toSave));
  }
  function undoSave() {
    if (saved) results?.remove(saved.result);
    setSaved(null);
  }

  function markPassed() {
    restoreFocus.current = false;
    kept?.delete(skill.id);
    onPassed();
  }

  const at = (action: "start" | "stop") => dispatch({ type: action, now: Date.now() });
  const tap = (action: "hit" | "miss" | "add") => dispatch({ type: action, now: Date.now() });
  const restart = () => {
    setSaved(null);
    setConfirming(false);
    dispatch({ type: "restart" });
  };
  const sides = sideCount(check);
  const titleId = `test-${skill.id}-title`;

  return createPortal(
    <div className="overlay test-overlay" onClick={safeClose}>
      <div
        ref={dialog}
        className="dialog test-mode"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="test-head">
          <h2 id={titleId}>{t.testMode.title(skill.name)}</h2>
          <button ref={closeButton} className="close" type="button" onClick={() => (worthKeeping ? setConfirming(true) : close())} disabled={busy}>
            {t.testMode.close}
          </button>
        </div>
        {confirming && worthKeeping && (
          <div className="test-confirm" role="alert">
            <p>{t.testMode.closeWarning}</p>
            <button className="btn primary" type="button" autoFocus onClick={() => {
              setConfirming(false);
              closeButton.current?.focus();
            }}>
              {t.testMode.keepGoing}
            </button>
            <button className="btn" type="button" onClick={close}>
              {t.testMode.closeAnyway}
            </button>
          </div>
        )}
        <p className="test-goal">
          {sides > 1 && <span className="test-side">{t.testMode.side(state.side + 1, sides)}</span>}
          {goalText(check, limit)}
        </p>

        <div className="test-clockface">
          <Display state={state} now={now} />
          {line && <TimerLine {...line} startedAt={state.startedAt} />}
        </div>

        <div className="test-controls">
          {running && check.kind === "hits" && (
            <>
              {!timedTries(check) && (
                <button className="btn test-big hit" type="button" onClick={() => tap("hit")}>
                  {t.testMode.hit}
                </button>
              )}
              <button className="btn test-big miss" type="button" onClick={() => tap("miss")}>
                {t.testMode.miss}
              </button>
            </>
          )}
          {running && check.kind === "count" && (
            <>
              <button
                className="btn primary test-big"
                type="button"
                aria-label={t.testMode.addLabel}
                onClick={() => tap("add")}
              >
                {t.testMode.add}
              </button>
              {check.inARow && (
                <button className="btn test-wide" type="button" onClick={() => dispatch({ type: "slip" })} disabled={state.count === 0}>
                  {t.testMode.slip}
                </button>
              )}
            </>
          )}
          {state.phase === "ready" && (
            <button className="btn primary test-big" type="button" onClick={() => at("start")}>
              {timedTries(check) ? t.testMode.startTry : t.testMode.start}
            </button>
          )}
          {running && check.kind === "time" && (
            <button className="btn primary test-big" type="button" onClick={() => at("stop")}>
              {t.testMode.stop}
            </button>
          )}
          {running && needsStart(check) && check.kind !== "time" && check.kind !== "hits" && (
            <button className="btn test-wide" type="button" onClick={() => at("stop")}>
              {t.testMode.giveUp}
            </button>
          )}
          {state.phase === "sideDone" && (
            <button className="btn primary test-wide" type="button" onClick={() => dispatch({ type: "nextSide" })}>
              {t.testMode.nextSide}
            </button>
          )}
          {state.phase === "passed" &&
            (canPass ? (
              <button className="btn primary test-wide" type="button" onClick={markPassed}>
                {t.testMode.markPassed}
              </button>
            ) : (
              <p className="hint">{t.testMode.alreadyPassed}</p>
            ))}
          {toSave !== null && !saved && (
            <button className="btn test-wide" type="button" onClick={saveTime}>
              {t.testMode.saveTime(t.testMode.seconds(toSave))}
            </button>
          )}
          {saved && (
            <p className="test-saved">
              <span role="status">
                {saved.best ? t.testMode.newBest(t.testMode.seconds(saved.result.value)) : t.testMode.saved(t.testMode.seconds(saved.result.value))}
              </span>{" "}
              <button className="link-btn" type="button" onClick={undoSave}>
                {t.testMode.undoSave}
              </button>
            </p>
          )}
          {showChallengeButton(!!saved, !!onChallenge, state.phase, check.kind) && (
            <button className="btn test-wide" type="button" onClick={() => onChallenge?.(skill.id)}>
              {t.testMode.challenge}
            </button>
          )}
        </div>

        <p className={`test-result ${state.phase}`} role="status">
          {resultText(state.phase)}
        </p>

        <div className="dialog-actions test-secondary">
          {canUndo(state) && (
            <button className="btn" type="button" onClick={() => dispatch({ type: "undo" })}>
              {t.testMode.undoTap}
            </button>
          )}
          {!isUntouched(state) && (
            <button className="btn" type="button" onClick={restart} disabled={busy}>
              {t.testMode.restart}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Display({ state, now }: { state: RunState; now: number }) {
  const check = state.check;
  if (check.kind === "hits") {
    return (
      <div className="test-display" aria-live="polite">
        <span className="test-number">{state.hits}</span>
        <span className="test-sub">
          {t.testMode.hitsFrom(state.tries)} · {t.testMode.hitsLeft(check.attempts - state.tries)}
        </span>
        {check.seconds !== undefined && (state.phase === "ready" || state.phase === "running") && (
          <span className="test-clock" aria-hidden="true">
            {formatClock(remaining(state, now) ?? 0, false)}
          </span>
        )}
      </div>
    );
  }
  if (check.kind === "count") {
    const left = remaining(state, now);
    return (
      <div className="test-display" aria-live="polite">
        <span className="test-number">{state.count}</span>
        <span className="test-sub">{t.testMode.countOf(check.needed)}</span>
        {left !== null && (
          <span className="test-clock" aria-hidden="true">
            {formatClock(left, false)}
          </span>
        )}
      </div>
    );
  }
  if (check.kind === "hold") {
    return (
      <div className="test-display">
        <span className="test-number test-number-time">{formatClock(remaining(state, now) ?? 0, false)}</span>
      </div>
    );
  }
  const runs = runCount(check);
  const runNumber = Math.min(state.times.length + (state.phase === "ready" || state.phase === "running" ? 1 : 0), runs);
  return (
    <div className="test-display">
      {runs > 1 && <span className="test-sub">{t.testMode.run(Math.max(runNumber, 1), runs)}</span>}
      <span className="test-number test-number-time">{formatClock(shownTime(state, now), true, language)}</span>
      {state.times.length > 0 && (
        <ol className="test-times" aria-label={t.testMode.times}>
          {state.times.map((time, i) => (
            <li key={i} className={state.limit !== null && time >= state.limit ? "slow" : undefined}>
              {formatClock(time, true, language)}
              {state.limit !== null && time >= state.limit && <span className="sr-only">{t.testMode.overLimit}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function shownTime(state: RunState, now: number): number {
  if (state.phase === "running") return elapsed(state, now);
  if (state.phase === "ready") return 0;
  return state.times[state.times.length - 1] ?? 0;
}

function goalText(check: RunnableCheck, limit: number | null): string {
  const d = t.testMode.duration;
  switch (check.kind) {
    case "hits":
      return [t.testMode.goalHits(check.needed, check.attempts), check.seconds ? t.testMode.eachTry(check.seconds) : ""].join(" ").trim();
    case "count":
      return check.seconds ? t.testMode.goalCountTimed(check.needed, d(check.seconds)) : t.testMode.goalCount(check.needed, Boolean(check.inARow));
    case "hold":
      return t.testMode.goalHold(d(check.seconds));
    case "time": {
      const main = limit === null ? t.testMode.goalTimeNoLimit : t.testMode.goalTime(d(limit));
      const extra = check.tries ? t.testMode.bestOf(check.tries) : check.reps ? t.testMode.everyRun(check.reps) : "";
      return `${main} ${extra}`.trim();
    }
  }
}

function resultText(phase: Phase): string {
  switch (phase) {
    case "passed":
      return t.testMode.passed;
    case "sideDone":
      return t.testMode.sideDone;
    case "failed":
      return t.testMode.failed;
    case "finished":
      return t.testMode.finished;
    default:
      return "";
  }
}

function isUntouched(state: RunState): boolean {
  return state.past.length === 0 && state.side === 0 && state.tries === 0 && state.count === 0 && state.times.length === 0 && state.startedAt === null && (state.phase === "ready" || state.phase === "running");
}

function isOver(state: RunState): boolean {
  return state.phase === "passed" || state.phase === "failed" || state.phase === "finished";
}

function useWakeLock() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let closed = false;
    const request = async () => {
      try {
        const next = await navigator.wakeLock.request("screen");
        if (closed) void next.release();
        else lock = next;
      } catch {
        // Refused (battery saver, or the page is hidden). The test still works; the screen may sleep.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, []);
}
