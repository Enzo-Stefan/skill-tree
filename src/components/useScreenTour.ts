import { useEffect, useState } from "react";
import { saveScreenTipSeen, screenTipSeen, TIP_SCREENS, type TipScreen } from "../lib/tutorial";
import { t } from "../i18n";
import { SCREEN_TOURS } from "./tour";

interface Open {
  screen: TipScreen;
  steps: { target: string; title: string; body: string }[];
  step: number;
}

/** The tip of the screen the player is on, the first time they open it. `blocked` holds it back while
 *  something else is in front (the Train tour, a dialog) or the screen is still loading. */
export function useScreenTour(tab: string, blocked: boolean) {
  const [open, setOpen] = useState<Open | null>(null);
  useEffect(() => {
    setOpen((prev) => (prev?.screen === tab ? prev : null));
    const screen = TIP_SCREENS.find((name) => name === tab);
    // The second check is for dialogs a screen opens itself.
    if (blocked || !screen || screenTipSeen(screen) || document.querySelector('[aria-modal="true"]')) return;
    const texts: Record<string, { title: string; body: string }> = t.screenTips[screen];
    const steps = SCREEN_TOURS[screen]
      .filter(({ target }) => document.querySelector(target))
      .map(({ id, target }) => ({ target, ...texts[id] }));
    if (!steps.length) return;
    saveScreenTipSeen(screen);
    setOpen({ screen, steps, step: 0 });
  }, [tab, blocked]);

  if (!open || open.screen !== tab || blocked) return null;
  return {
    ...open,
    setStep: (step: number) => setOpen({ ...open, step }),
    close: () => {
      setOpen(null);
      // A later step may have scrolled down. It was a first visit, so start at the top again.
      const shown = document.querySelector(".content > .screen:not(.screen-leaving)");
      if (shown) shown.scrollTop = 0;
    },
  };
}
