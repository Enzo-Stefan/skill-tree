import { FEET, mergeCard, NO_STAMPS, SAVED_POSITIONS, type CardStamps, type PlayerCard, type StampedCard } from "./ratingHistory";

export { mergeCard };

const KEY = "skill-tree:card";

export const EMPTY_CARD: PlayerCard = { position: null, foot: null };

export function cleanCard(raw: unknown): PlayerCard {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    position: SAVED_POSITIONS.find((p) => p === r.position) ?? null,
    foot: FEET.find((f) => f === r.foot) ?? null,
  };
}

export const sameCard = (a: PlayerCard, b: PlayerCard): boolean => a.position === b.position && a.foot === b.foot;

export const sameStamped = (a: StampedCard, b: StampedCard): boolean => sameCard(a, b) && a.at.position === b.at.position && a.at.foot === b.at.foot;

const cleanStamp = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

export interface Touched {
  position: boolean;
  foot: boolean;
}

export interface StoredCard {
  card: PlayerCard;
  at: CardStamps;
  userId: string | null;
}

export const EMPTY_STORED: StoredCard = { card: EMPTY_CARD, at: NO_STAMPS, userId: null };

const later = (local: number | null, account: number | null): number | null => (account === null ? local : Math.max(local ?? 0, account + 1));

export function reconcileCard(account: StampedCard, local: StampedCard, owner: string | null, userId: string, touched: Touched): StampedCard {
  const base = owner === null || owner === userId ? mergeCard(account, local) : account;
  return {
    position: touched.position ? local.position : base.position,
    foot: touched.foot ? local.foot : base.foot,
    // A pick made now is newer than what the account held, even if another device's clock runs ahead.
    at: { position: touched.position ? later(local.at.position, account.at.position) : base.at.position, foot: touched.foot ? later(local.at.foot, account.at.foot) : base.at.foot },
  };
}

export function loadStored(): StoredCard {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_STORED;
    const parsed: unknown = JSON.parse(raw);
    const r = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
    const stamps = (r.at && typeof r.at === "object" ? r.at : {}) as Record<string, unknown>;
    // A card saved before owners were recorded has no userId and counts as made signed out; one saved before stamps has none.
    return { card: cleanCard(parsed), at: { position: cleanStamp(stamps.position), foot: cleanStamp(stamps.foot) }, userId: typeof r.userId === "string" && r.userId !== "" ? r.userId : null };
  } catch {
    return EMPTY_STORED;
  }
}

export function storeCard(card: PlayerCard, userId: string | null = null, at: CardStamps = NO_STAMPS): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...card, userId, at }));
  } catch {
    // Storage can be full or blocked. The choice is still kept in memory and in the account.
  }
}
