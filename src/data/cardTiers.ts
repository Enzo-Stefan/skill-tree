// Finishes of the player card (#189). `min` is the lowest overall rating (0 to 99) that earns the finish.
// Thresholds are adjustable: keep the list in ascending order and the first one at 0.
export const CARD_TIERS = [
  { id: "glass", min: 0 },
  { id: "frost", min: 25 },
  { id: "aurora", min: 50 },
  { id: "crystal", min: 75 },
] as const;

export type CardTierId = (typeof CARD_TIERS)[number]["id"];

export function cardTier(overall: number): CardTierId {
  return CARD_TIERS.reduce<CardTierId>((found, tier) => (overall >= tier.min ? tier.id : found), CARD_TIERS[0].id);
}

/** Each finish's two hues for the share image, which a canvas cannot read from CSS. Share images are always dark, so
    these are the dark --finish-* values in tokens.css (a test keeps them equal). */
export const FINISH_SHARE_HUES: Record<CardTierId, readonly [string, string]> = {
  glass: ["#8c8c8c", "#8c8c8c"],
  frost: ["#5aa9e6", "#5aa9e6"],
  aurora: ["#2fbf91", "#5a8fe6"],
  crystal: ["#a77bf3", "#e6a23c"],
};
