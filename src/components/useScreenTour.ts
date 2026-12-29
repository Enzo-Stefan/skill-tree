import { useEffect, useRef, useState } from "react";
import { saveScreenTipSeen, screenTipSeen, TIP_SCREENS } from "../lib/tutorial";
import { t } from "../i18n";
import { SCREEN_TOURS } from "./tour";

interface Open {
  tab: string;
  steps: { target: string; title: string; body: string }[];
  step: number;
}

/** The tip of the screen the player is on, the first time they open it. `blocked` holds it back while
 *  something else is in front (the Train tour, a dialog) or the screen is still loading. */
export function useScreenTour(tab: string, blocked: boolean) {
  const [open, setOpen] = useState<Open | null>(null);
  // Decided on arrival, so resetting the tips while on a screen waits for the next visit.
  const visit = useRef({ tab: "", due: false });
  useEffect(() => {
    setOpen((prev) => (prev?.tab === tab ? prev : null));
    // My stats shows what the Progress tab shows, so they share one tip.
    const screen = TIP_SCREENS.find((name) => name === (tab === "stats" ? "progress" : tab));
    if (visit.current.tab !== tab) visit.current = { tab, due: !!screen && !screenTipSeen(screen) };
    // The second check is for dialogs a screen opens itself.
    if (blocked || !screen || !visit.current.due || document.querySelector('[aria-modal="true"]')) return;
    const texts: Record<string, { title: string; body: string }> = t.screenTips[screen];
    const steps = SCREEN_TOURS[screen]
      .filter(({ target }) => document.querySelector(target))
      .map(({ id, target }) => ({ target, ...texts[id] }));
    if (!steps.length) return;
    visit.current.due = false;
    saveScreenTipSeen(screen);
    setOpen({ tab, steps, step: 0 });
  }, [tab, blocked]);

  if (!open || open.tab !== tab || blocked) return null;
  return {
    ...open,
    setStep: (step: number) => setOpen({ ...open, step }),
    close: () => {
      setOpen(null);
      // A later step may have scrolled down. It was a first visit, so start at the top again.
      const shown = document.querySelector(".content > .screen:not(.screen-leaving)");
      if (!shown) return;
      shown.scrollTop = shown.scrollLeft = 0;
      // What had focus before may be gone (Areas) or the fading copy of the last screen (laptop).
      // Later, because the card holds on to focus until it is gone.
      window.setTimeout(() => {
        const title = shown.querySelector<HTMLElement>(".screen-title");
        title?.setAttribute("tabindex", "-1");
        title?.focus({ preventScroll: true });
      });
    },
  };
}
