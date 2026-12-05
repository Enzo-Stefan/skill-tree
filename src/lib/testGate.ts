import type { Skill } from "../types";

export const TEST_REQUIRED_FROM_ROW = 3;

export function needsTest(skill: Skill): boolean {
  return skill.branch !== null && skill.row >= TEST_REQUIRED_FROM_ROW && skill.check !== undefined && skill.check.kind !== "done";
}
