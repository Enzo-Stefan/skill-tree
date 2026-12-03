// Finishes of the player card (#189). `min` is the lowest overall rating (0 to 99) that earns the finish.
// Thresholds are adjustable: keep the list in ascending order and the first one at 0.
export const CARD_TIERS = [
  { id: "glass", min: 0 },
  { id: "frost", min: 25 },
  { id: "aurora", min: 50 },
  { id: "prism", min: 75 },
] as const;

export type CardTierId = (typeof CARD_TIERS)[number]["id"];

export function cardTier(overall: number): CardTierId {
  return CARD_TIERS.reduce<CardTierId>((found, tier) => (overall >= tier.min ? tier.id : found), CARD_TIERS[0].id);
}
