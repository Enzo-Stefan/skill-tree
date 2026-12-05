import type { Skill, Tree } from "../types";

export function inUnlockOrder(skills: Skill[]): Skill[] {
  return [...skills].sort((a, b) => a.row - b.row || a.x - b.x);
}

export type NextUpReason = "start" | "final" | "least" | "even";

export function nextUpReason(tree: Tree, skill: Skill, done: Set<string>): NextUpReason {
  if (skill.requires.length === 0) return "start";
  if (skill.branch === null) return "final";
  const share = (branchId: string) => {
    const skills = tree.skills.filter((s) => s.branch === branchId);
    return skills.filter((s) => done.has(s.id)).length / skills.length;
  };
  const mine = share(skill.branch);
  const others = tree.branches.filter((b) => b.id !== skill.branch).map((b) => share(b.id)).filter((s) => s < 1);
  return others.every((s) => mine < s) ? "least" : "even";
}
