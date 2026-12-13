import { STEPS_PER_LEVEL } from "./progress";
import { amountFor, award, hasAward, masteryKey, type MasteryTier, type XpEvent } from "./xp";

export const TIERS: MasteryTier[] = ["bronze", "silver", "gold"];
export const STEPS_BETWEEN_TIERS = STEPS_PER_LEVEL;
// The top player step: 4 levels of STEPS_PER_LEVEL, as in football. A tree with more levels needs this raised
// (mastery.test.ts checks every tree fits).
export const MAX_STEP = 16;

export const LEGACY_STEP = 1;

export const stepAtKey = (skillId: string, tier: MasteryTier, step: number) => `stepat:${skillId}:${tier}:${step}`;

export interface SkillMastery {
  tier: MasteryTier | null;
  steps: Partial<Record<MasteryTier, number>>;
}

export function masteryOf(events: XpEvent[]): Record<string, SkillMastery> {
  const out: Record<string, SkillMastery> = Object.create(null);
  for (const e of events) {
    if (!e.active) continue;
    const m = /^mastery:(.+):(bronze|silver|gold)$/.exec(e.key);
    if (!m) continue;
    const skillId = m[1]!;
    const tier = m[2] as MasteryTier;
    const entry = (out[skillId] ??= { tier: null, steps: {} });
    if (!entry.tier || TIERS.indexOf(tier) > TIERS.indexOf(entry.tier)) entry.tier = tier;
  }
  for (const e of events) {
    if (!e.active) continue;
    const m = /^stepat:(.+):(bronze|silver|gold):(\d{1,2})$/.exec(e.key);
    if (!m || !out[m[1]!]) continue;
    const tier = m[2] as MasteryTier;
    out[m[1]!]!.steps[tier] = Math.max(out[m[1]!]!.steps[tier] ?? 0, Number(m[3]));
  }
  for (const e of events) {
    const m = e.active ? /^skill:(.+):pass$/.exec(e.key) : null;
    if (m && !out[m[1]!]) out[m[1]!] = { tier: "bronze", steps: { bronze: LEGACY_STEP } };
  }
  return out;
}

export function tiersOf(events: XpEvent[]): Record<string, MasteryTier> {
  const out: Record<string, MasteryTier> = Object.create(null);
  for (const [id, m] of Object.entries(masteryOf(events))) if (m.tier) out[id] = m.tier;
  return out;
}

export function recordPass(events: XpEvent[], skillId: string, step: number, now: string): XpEvent[] {
  if (hasAward(events, masteryKey(skillId, "bronze"))) return events;
  const at = Math.min(MAX_STEP, Math.max(LEGACY_STEP, Math.round(step)));
  const withTier = award(events, masteryKey(skillId, "bronze"), amountFor(masteryKey(skillId, "bronze")), now);
  return award(withTier, stepAtKey(skillId, "bronze", at), 0, now);
}

export interface NextTier {
  tier: "silver" | "gold";
  step: number;
}

// The tier a retest can still give, and the player step it needs. Null when not passed, already gold, or out of reach.
export function nextTier(info: SkillMastery | undefined): NextTier | null {
  if (!info?.tier || info.tier === "gold") return null;
  const heldAt = info.steps[info.tier] ?? LEGACY_STEP;
  if (heldAt >= MAX_STEP) return null;
  return { tier: info.tier === "bronze" ? "silver" : "gold", step: Math.min(MAX_STEP, heldAt + STEPS_BETWEEN_TIERS) };
}

export type RetestResult = "silver" | "gold" | "tooSoon" | "maxed" | "notPassed";

export function recordRetest(events: XpEvent[], skillId: string, step: number, now: string): { events: XpEvent[]; result: RetestResult } {
  const info = masteryOf(events)[skillId];
  if (!info?.tier) return { events, result: "notPassed" };
  if (info.tier === "gold") return { events, result: "maxed" };
  const next = nextTier(info);
  const at = Math.min(MAX_STEP, Math.max(0, Math.round(step)));
  if (!next || at < next.step) return { events, result: "tooSoon" };
  const withTier = award(events, masteryKey(skillId, next.tier), amountFor(masteryKey(skillId, next.tier)), now);
  return { events: award(withTier, stepAtKey(skillId, next.tier, at), 0, now), result: next.tier };
}
