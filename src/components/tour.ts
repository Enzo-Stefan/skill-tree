import type { TipScreen } from "../lib/tutorial";

/** The tutorial's steps: what each one points at, and which screen it needs. */
export const TOUR_STEPS = [
  { id: "area", screen: "areas", target: ".chooser-list" },
  { id: "part", screen: "parts", target: ".chooser-list" },
  { id: "skill", screen: "skill", target: ".panel .drill" },
  { id: "test", screen: "skill", target: ".panel .test" },
  { id: "tabs", screen: "areas", target: '.tabbar [data-tab="progress"], .tabbar [data-tab="menu"]' },
] as const;

// A screen's copy that is fading out must not be picked up.
const S = ".screen:not(.screen-leaving)";

/** The short tip for each later screen. A step whose target is not on screen is left out. */
export const SCREEN_TOURS: Record<TipScreen, readonly { id: string; target: string }[]> = {
  progress: [
    { id: "points", target: `${S} [aria-labelledby="progress-form"] .card-row` },
    { id: "week", target: `${S} [aria-labelledby="progress-week"] .card-row` },
    { id: "more", target: `${S} > details.more:first-of-type .more-summary` },
  ],
  areas: [
    { id: "switch", target: `${S} .tree-switch` },
    { id: "parts", target: `${S} .branch-tab:first-child` },
    { id: "album", target: `${S} .album-head` },
  ],
  plan: [
    { id: "views", target: `.training${S} .seg` },
    { id: "week", target: `.training${S} .seg-btn:last-child` },
  ],
  career: [
    { id: "totals", target: `${S} [aria-labelledby="career-totals"] .card-label` },
    { id: "xp", target: `${S} [aria-labelledby="career-xp"] .card-row` },
    { id: "history", target: `${S} [aria-labelledby="career-ratings"] .card-label` },
  ],
  leaderboard: [
    { id: "rank", target: `.leaderboard${S} .screen-title` },
    { id: "join", target: `.leaderboard${S} [data-tour="join"]` },
    { id: "compare", target: `.leaderboard${S} .lb-tabs` },
  ],
  settings: [
    { id: "options", target: `${S} .screen-title` },
    { id: "again", target: `${S} [data-tour="replay"]` },
  ],
};
