import type { MasteryTier } from "../lib/xp";


export const TIER_PIPS: Record<MasteryTier, number> = { bronze: 1, silver: 2, gold: 3 };

/** How much of a card's foil edge is filled for a tier. A passed skill with no recorded tier has none. */
export const FOIL_FILL: Record<MasteryTier, number> = { bronze: 1 / 3, silver: 2 / 3, gold: 1 };
