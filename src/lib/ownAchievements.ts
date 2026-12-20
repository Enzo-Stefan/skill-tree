import type { SupabaseClient } from "@supabase/supabase-js";
import { OWN_XP, OWN_XP_ENTRIES } from "../data/xp";
import { xpLevel, type XpEvent } from "./xp";
import type { XpState } from "./useXp";

export const OWN_TITLE_MAX = 60;
export const OWN_DESCRIPTION_MAX = 200;
export const OWN_LIVE_MAX = 100;
const STORED_MAX = 5000;
const PAGE = 1000;
const PUSH_MAX = 500;
const ID = /^[a-z0-9-]{8,40}$/;

export interface OwnAchievement {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  deleted: boolean;
}

export interface OwnStore {
  owner: string | null;
  items: OwnAchievement[];
}

const clip = (s: string, max: number) => Array.from(s.trim()).slice(0, max).join("").trim();

export const liveOwn = (items: OwnAchievement[]) => items.filter((i) => !i.deleted);

export function cleanOwn(raw: unknown): OwnAchievement[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, OwnAchievement>();
  for (const e of raw) {
    if (typeof e !== "object" || e === null) continue;
    const { id, title, description, createdAt, deleted } = e as Partial<OwnAchievement>;
    if (typeof id !== "string" || !ID.test(id) || typeof createdAt !== "string" || Number.isNaN(Date.parse(createdAt))) continue;
    const gone = deleted === true || byId.get(id)?.deleted === true;
    const name = typeof title === "string" ? clip(title, OWN_TITLE_MAX) : "";
    if (!gone && !name) continue;
    byId.set(id, {
      id,
      title: gone ? "" : name,
      description: gone || typeof description !== "string" ? "" : clip(description, OWN_DESCRIPTION_MAX),
      createdAt: new Date(createdAt).toISOString(),
      deleted: gone,
    });
  }
  const all = [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const spare = all.length - STORED_MAX;
  if (spare <= 0) return all;
  const dropped = new Set(all.filter((i) => i.deleted).slice(0, spare));
  return all.filter((i) => !dropped.has(i)).slice(0, STORED_MAX);
}

export const mergeOwn = (a: OwnAchievement[], b: OwnAchievement[]) => cleanOwn([...a, ...b]);

export const sameOwn = (a: OwnAchievement[], b: OwnAchievement[]) =>
  a.length === b.length && a.every((x, i) => x.id === b[i]!.id && x.deleted === b[i]!.deleted);

export function addOwn(items: OwnAchievement[], title: string, description: string, id: string, now: string): OwnAchievement[] {
  if (!clip(title, OWN_TITLE_MAX) || !clip(description, OWN_DESCRIPTION_MAX) || liveOwn(items).length >= OWN_LIVE_MAX) return items;
  return cleanOwn([...items, { id, title, description, createdAt: now, deleted: false }]);
}

export function removeOwn(items: OwnAchievement[], id: string): OwnAchievement[] {
  return items.map((i) => (i.id === id ? { ...i, title: "", description: "", deleted: true } : i));
}

export const removeAllOwn = (items: OwnAchievement[]) => items.reduce((next, i) => removeOwn(next, i.id), items);

export const newOwnId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`;

export function ownXpEvents(items: OwnAchievement[]): XpEvent[] {
  return liveOwn(items)
    .slice(0, OWN_XP_ENTRIES)
    .map((i, n) => ({ key: `own:${n + 1}`, xp: OWN_XP, active: true, at: i.createdAt }));
}

export const ownXp = (items: OwnAchievement[]) => ownXpEvents(items).length * OWN_XP;

export function withOwnXp(xp: XpState, items: OwnAchievement[]): XpState {
  const total = xp.total + ownXp(items);
  return { ...xp, total, level: xpLevel(total) };
}

const key = (treeId: string) => `skill-tree:${treeId}:own`;

function read(name: string): OwnStore {
  try {
    const raw = JSON.parse(localStorage.getItem(name) ?? "null") as Partial<OwnStore> | null;
    return { owner: typeof raw?.owner === "string" ? raw.owner : null, items: cleanOwn(raw?.items) };
  } catch {
    return { owner: null, items: [] };
  }
}

function write(name: string, store: OwnStore): void {
  try {
    localStorage.setItem(name, JSON.stringify(store));
  } catch {
    return;
  }
}

export const ownKey = key;
export const loadOwn = (treeId: string) => read(key(treeId));
export function saveOwn(treeId: string, store: OwnStore): void {
  const saved = read(key(treeId));
  write(key(treeId), saved.owner === store.owner ? { owner: store.owner, items: mergeOwn(saved.items, store.items) } : store);
}

export function claimOwn(treeId: string, store: OwnStore, userId: string): OwnStore {
  if (store.owner === userId) return store;
  if (store.owner === null) return { owner: userId, items: store.items };
  write(`${key(treeId)}:${store.owner}`, store);
  return { owner: userId, items: read(`${key(treeId)}:${userId}`).items };
}

interface Row {
  id: string;
  title: string;
  description: string;
  created_at: string;
  deleted: boolean;
}

export async function fetchOwn(client: SupabaseClient, treeId: string): Promise<OwnAchievement[]> {
  const rows: Row[] = [];
  for (let from = 0; from < STORED_MAX; from += PAGE) {
    const { data, error } = await client
      .from("own_achievements")
      .select("id, title, description, created_at, deleted")
      .eq("tree_id", treeId)
      .order("deleted", { ascending: true })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as Row[];
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  return cleanOwn(rows.map((r) => ({ id: r.id, title: r.title, description: r.description, createdAt: r.created_at, deleted: r.deleted })));
}

export async function pushOwn(client: SupabaseClient, treeId: string, items: OwnAchievement[]): Promise<void> {
  for (let i = 0; i < items.length; i += PUSH_MAX) {
    const { error } = await client.rpc("save_own_achievements", { p_tree_id: treeId, p_items: items.slice(i, i + PUSH_MAX) });
    if (error) throw new Error(error.message);
  }
}
