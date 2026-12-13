import type { Skill, SkillState, Tree } from "../types";
import type { MasteryTier } from "../lib/xp";
import { t } from "../i18n";

export const TIER_PIPS: Record<MasteryTier, number> = { bronze: 1, silver: 2, gold: 3 };

/** How much of a card's foil edge is filled for a tier. A passed skill with no recorded tier has none. */
export const FOIL_FILL: Record<MasteryTier, number> = { bronze: 1 / 3, silver: 2 / 3, gold: 1 };

/** What a skill's card reads out: passed (with its tier), what a locked skill waits for, or ready to train. */
export function skillStatus(tree: Tree, done: Set<string>, skill: Skill, state: SkillState, tier?: MasteryTier): string {
  if (state === "done") return tier ? t.tree.passedWith(t.tree.mastery[tier]) : t.tree.passed;
  if (state === "locked") {
    const waitingFor = skill.requires.filter((id) => !done.has(id)).map((id) => tree.skills.find((s) => s.id === id)?.name ?? id);
    return t.tree.after(waitingFor);
  }
  return t.panel.status.available;
}
