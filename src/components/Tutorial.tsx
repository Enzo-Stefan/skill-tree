import { useEffect, useRef, useState } from "react";
import { TOUR_STEPS } from "./tour";
import { useModalFocus } from "./useModalFocus";
import { t } from "../i18n";
import "../tour.css";

interface Props {
  step: number;
  onStep: (step: number) => void;
  onClose: () => void;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
  /** Where the card goes so that it covers as little of the target as it can. */
  card: "top" | "bottom" | "left" | "right";
}

const SETTLE_MS = 350;

/** The area around every element matching the selector, cut to the screen. */
function boxAround(selector: string): Box | null {
  const rects = [...document.querySelectorAll(selector)].map((e) => e.getBoundingClientRect());
  if (!rects.length) return null;
  const { innerWidth: w, innerHeight: h } = window;
  const top = Math.max(0, Math.min(...rects.map((r) => r.top)));
  const left = Math.max(0, Math.min(...rects.map((r) => r.left)));
  const bottom = Math.min(h, Math.max(...rects.map((r) => r.bottom)));
  const right = Math.min(w, Math.max(...rects.map((r) => r.right)));
  const sideways = h <= 500 && w > h && Math.max(left, w - right) >= 200;
  const card = sideways ? (left > w - right ? "left" : "right") : top > h - bottom ? "top" : "bottom";
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top), card };
}

/** A small card that explains one part of the real screen, with that part highlighted. It only looks:
 *  the screen behind it can't be tapped, so nothing about the player changes. */
export function Tutorial({ step, onStep, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const { id, target } = TOUR_STEPS[step];
  const last = step === TOUR_STEPS.length - 1;
  // The screen behind takes focus for itself when it changes (a new chooser step, the sheet opening).
  // Keep it in the card. Declared first, so it is gone before focus is handed back on close.
  useEffect(() => {
    const keep = (e: FocusEvent) => {
      if (!dialog.current?.contains(e.target as Node)) next.current?.focus({ preventScroll: true });
    };
    document.addEventListener("focusin", keep);
    return () => document.removeEventListener("focusin", keep);
  }, []);
  useModalFocus(dialog, onClose);

  // The screen under the card changes with the step and can still be moving (the sheet slides up),
  // so follow the target frame by frame.
  useEffect(() => {
    let frame = 0;
    let until = 0;
    let seen = "";
    let scrolled = false;
    const scroll = () => {
      const element = document.querySelector(target);
      element?.scrollIntoView?.({ block: "nearest" });
      return !!element;
    };
    const follow = () => {
      scrolled ||= scroll();
      const found = boxAround(target);
      const key = JSON.stringify(found);
      if (key !== seen) {
        seen = key;
        setBox(found);
      }
      frame = performance.now() < until ? requestAnimationFrame(follow) : 0;
    };
    const watch = () => {
      until = performance.now() + SETTLE_MS;
      if (!frame) follow();
    };
    const moves = ["transitionend", "animationend"];
    moves.forEach((type) => document.addEventListener(type, watch));
    window.addEventListener("resize", watch);
    watch();
    // Again once the sheet has settled.
    const settled = window.setTimeout(() => {
      scroll();
      watch();
    }, SETTLE_MS);
    next.current?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settled);
      moves.forEach((type) => document.removeEventListener(type, watch));
      window.removeEventListener("resize", watch);
    };
  }, [step, target]);

  const noProgressTab = id === "tabs" && !document.querySelector('.tabbar [data-tab="progress"]');
  const text = t.tour.steps[noProgressTab ? "settings" : id];
  return (
    // "overlay" also tells the skill sheet that Escape belongs to the dialog on top of it.
    <div className="overlay tour" data-dim={!box || undefined}>
      {box && <div className="tour-highlight" aria-hidden="true" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} />}
      <div ref={dialog} className="dialog tour-card" data-at={box?.card ?? "bottom"} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
        <div aria-live="polite">
          <p className="tour-count">{t.tour.count(step + 1, TOUR_STEPS.length)}</p>
          <h2 id="tour-title">{text.title}</h2>
          <p id="tour-body">{text.body}</p>
        </div>
        <div className="tour-actions">
          {!last && (
            <button type="button" className="btn tour-skip" onClick={onClose}>
              {t.tour.skip}
            </button>
          )}
          {step > 0 && (
            <button type="button" className="btn" onClick={() => onStep(step - 1)}>
              {t.tour.back}
            </button>
          )}
          <button type="button" className="btn primary" ref={next} onClick={() => (last ? onClose() : onStep(step + 1))}>
            {last ? t.tour.done : t.tour.next}
          </button>
        </div>
      </div>
    </div>
  );
}
