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

export const FINISH_SHARE_HUES: Record<CardTierId, readonly [string, string]> = {
  glass: ["#8c8c8c", "#8c8c8c"],
  frost: ["#5aa9e6", "#5aa9e6"],
  aurora: ["#2fbf91", "#5a8fe6"],
  crystal: ["#a77bf3", "#e6a23c"],
};
