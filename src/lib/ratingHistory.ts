import type { SupabaseClient } from "@supabase/supabase-js";
import { weekOf, type WeekKey } from "./streak";
import type { Ratings } from "./ratings";

export interface RatingSnapshot {
  week: WeekKey;
  ratings: Record<string, number>;
  overall: number;
  at: string;
}

export const MAX_SNAPSHOTS = 520;

const isIso = (s: unknown): s is string => typeof s === "string" && s.length <= 40 && !Number.isNaN(Date.parse(s));
const isRating = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 99;

function isMonday(week: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(week);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d && date.getUTCDay() === 1;
}

const sameRatings = (a: Record<string, number>, b: Record<string, number>) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

export function recordWeek(history: RatingSnapshot[], today: string, ratings: Ratings, now: string): RatingSnapshot[] {
  const week = weekOf(today);
  const existing = history.find((s) => s.week === week);
  if (existing && existing.overall === ratings.overall && sameRatings(existing.ratings, ratings.branches)) return history;
  const next: RatingSnapshot = { week, ratings: { ...ratings.branches }, overall: ratings.overall, at: now };
  return cleanSnapshots([...history.filter((s) => s.week !== week), next]);
}

export function cleanSnapshots(raw: unknown): RatingSnapshot[] {
  if (!Array.isArray(raw)) return [];
  const byWeek = new Map<string, RatingSnapshot>();
  for (const e of raw) {
    if (typeof e !== "object" || e === null) continue;
    const { week, ratings, overall, at } = e as Partial<RatingSnapshot>;
    if (typeof week !== "string" || !isMonday(week) || !isRating(overall) || !isIso(at)) continue;
    if (typeof ratings !== "object" || ratings === null || Array.isArray(ratings)) continue;
    const entries = Object.entries(ratings);
    if (entries.length > 12 || !entries.every(([k, v]) => /^[a-z0-9_-]{1,32}$/.test(k) && isRating(v))) continue;
    const next: RatingSnapshot = { week, ratings: { ...ratings }, overall, at };
    const prev = byWeek.get(week);
    if (!prev || Date.parse(next.at) > Date.parse(prev.at)) byWeek.set(week, next);
  }
  return [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week)).slice(-MAX_SNAPSHOTS);
}

export function mergeSnapshots(a: unknown, b: unknown): RatingSnapshot[] {
  return cleanSnapshots([...cleanSnapshots(a), ...cleanSnapshots(b)]);
}

export function sameSnapshots(a: RatingSnapshot[], b: RatingSnapshot[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  const byWeek = new Map(b.map((s) => [s.week, s]));
  return a.every((s) => {
    const o = byWeek.get(s.week);
    return o !== undefined && o.at === s.at && o.overall === s.overall && sameRatings(o.ratings, s.ratings);
  });
}

const storageKey = (treeId: string) => `skill-tree:${treeId}:ratings`;

export function loadSnapshots(treeId: string): RatingSnapshot[] {
  try {
    const raw = localStorage.getItem(storageKey(treeId));
    return raw ? cleanSnapshots(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function saveSnapshots(treeId: string, history: RatingSnapshot[]): void {
  try {
    localStorage.setItem(storageKey(treeId), JSON.stringify(history));
  } catch {
    // Storage can be full or blocked. The next week's snapshot is taken again.
  }
}

interface Row {
  week: string;
  ratings: unknown;
  overall: number;
  at: string;
}

export async function fetchSnapshots(client: SupabaseClient, treeId: string): Promise<RatingSnapshot[]> {
  const { data, error } = await client.from("rating_snapshots").select("week, ratings, overall, at").eq("tree_id", treeId).limit(MAX_SNAPSHOTS);
  if (error) throw new Error(error.message);
  return cleanSnapshots(((data ?? []) as Row[]).map((r) => ({ week: r.week, ratings: r.ratings, overall: r.overall, at: r.at })));
}

/** Saves a history to the account, 300 snapshots at a time (the most save_rating_snapshots accepts). */
export async function pushSnapshots(client: SupabaseClient, treeId: string, history: RatingSnapshot[]): Promise<void> {
  for (let i = 0; i < history.length; i += 300) {
    const { error } = await client.rpc("save_rating_snapshots", { p_tree_id: treeId, p_snapshots: history.slice(i, i + 300) });
    if (error) throw new Error(error.message);
  }
}

export type PositionGroup = "GK" | "DEF" | "MID" | "FWD";
export type PlayerPosition = PositionGroup | "RB" | "LB" | "CB" | "RWB" | "LWB" | "CDM" | "CM" | "CAM" | "RM" | "LM" | "RW" | "LW" | "CF" | "ST";
export type PreferredFoot = "left" | "right" | "both";
export const POSITIONS: PlayerPosition[] = ["GK", "RB", "LB", "CB", "RWB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "CF", "ST"];
const GROUPS: Record<PlayerPosition, PositionGroup> = {
  GK: "GK",
  DEF: "DEF", RB: "DEF", LB: "DEF", CB: "DEF", RWB: "DEF", LWB: "DEF",
  MID: "MID", CDM: "MID", CM: "MID", CAM: "MID", RM: "MID", LM: "MID",
  FWD: "FWD", RW: "FWD", LW: "FWD", CF: "FWD", ST: "FWD",
};
export const SAVED_POSITIONS = Object.keys(GROUPS) as PlayerPosition[];
export const positionGroup = (position: string | null): PositionGroup | null => SAVED_POSITIONS.includes(position as PlayerPosition) ? GROUPS[position as PlayerPosition] : null;
export const FEET: PreferredFoot[] = ["left", "right", "both"];

export interface PlayerCard {
  position: PlayerPosition | null;
  foot: PreferredFoot | null;
}

export interface CardStamps {
  position: number | null;
  foot: number | null;
}

export const NO_STAMPS: CardStamps = { position: null, foot: null };

export type StampedCard = PlayerCard & { at: CardStamps };

const toMs = (v: unknown): number | null => {
  const ms = typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isFinite(ms) ? ms : null;
};
const toIso = (ms: number | null): string | null => (ms === null ? null : new Date(ms).toISOString());

export async function fetchCard(client: SupabaseClient, userId: string): Promise<StampedCard> {
  const { data, error } = await client.from("player_cards").select("player_position, preferred_foot, position_at, foot_at").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  const p = (data as { player_position: string | null; preferred_foot: string | null; position_at: string | null; foot_at: string | null } | null) ?? { player_position: null, preferred_foot: null, position_at: null, foot_at: null };
  return {
    position: SAVED_POSITIONS.includes(p.player_position as PlayerPosition) ? (p.player_position as PlayerPosition) : null,
    foot: FEET.includes(p.preferred_foot as PreferredFoot) ? (p.preferred_foot as PreferredFoot) : null,
    at: { position: toMs(p.position_at), foot: toMs(p.foot_at) },
  };
}

export async function saveCard(client: SupabaseClient, userId: string, card: PlayerCard, at: CardStamps = NO_STAMPS): Promise<void> {
  const row = { user_id: userId, player_position: card.position, preferred_foot: card.foot, position_at: toIso(at.position), foot_at: toIso(at.foot) };
  const { error } = await client.from("player_cards").upsert(row, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}
