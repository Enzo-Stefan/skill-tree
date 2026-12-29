import { useEffect, useRef, useState } from "react";
import { TOUR_STEPS } from "./tour";
import { useModalFocus } from "./useModalFocus";
import { t } from "../i18n";
import "../tour.css";

interface Props {
  /** The steps to show. Left out, this is the first-visit tour of Train. */
  steps?: readonly { target: string; title: string; body: string }[];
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
/** The space between the target and the ring around it, so the ring does not cut into its text. */
const PAD = 6;

function trainText(id: (typeof TOUR_STEPS)[number]["id"]) {
  const noProgressTab = id === "tabs" && !document.querySelector('.tabbar [data-tab="progress"]');
  return t.tour.steps[noProgressTab ? "settings" : id];
}

/** The area around every element matching the selector, cut to the screen. */
function boxAround(selector: string): Box | null {
  const rects = [...document.querySelectorAll(selector)].map((e) => e.getBoundingClientRect());
  if (!rects.length) return null;
  const { innerWidth: w, innerHeight: h } = window;
  const top = Math.max(0, Math.min(...rects.map((r) => r.top)) - PAD);
  const left = Math.max(0, Math.min(...rects.map((r) => r.left)) - PAD);
  const bottom = Math.min(h, Math.max(...rects.map((r) => r.bottom)) + PAD);
  const right = Math.min(w, Math.max(...rects.map((r) => r.right)) + PAD);
  const sideways = h <= 500 && w > h && Math.max(left, w - right) >= 200;
  const card = sideways ? (left > w - right ? "left" : "right") : top > h - bottom ? "top" : "bottom";
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top), card };
}

/** A small card that explains one part of the real screen, with that part highlighted. It only looks:
 *  the screen behind it can't be tapped, so nothing about the player changes. */
export function Tutorial({ steps, step, onStep, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const count = (steps ?? TOUR_STEPS).length;
  const { target } = (steps ?? TOUR_STEPS)[step];
  const last = step === count - 1;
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
      const elements = document.querySelectorAll(target);
      // The last one first: if they don't all fit, the first one wins.
      elements[elements.length - 1]?.scrollIntoView?.({ block: "nearest" });
      elements[0]?.scrollIntoView?.({ block: "nearest" });
      return elements.length > 0;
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
    // Rows that arrive late (the leaderboard) push the target without any of those events.
    const added = new MutationObserver(watch);
    const content = document.querySelector(".content");
    if (content) added.observe(content, { childList: true, subtree: true });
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
      added.disconnect();
    };
  }, [step, target]);

  const text = steps ? steps[step] : trainText(TOUR_STEPS[step].id);
  return (
    // "overlay" also tells the skill sheet that Escape belongs to the dialog on top of it.
    <div className="overlay tour" data-dim={!box || undefined}>
      {box && <div className="tour-highlight" aria-hidden="true" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} />}
      <div ref={dialog} className="dialog tour-card" data-at={box?.card ?? "bottom"} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
        <button type="button" className="tour-close" aria-label={t.tour.close} onClick={onClose}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div aria-live="polite">
          <p className="tour-count">{t.tour.count(step + 1, count)}</p>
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
