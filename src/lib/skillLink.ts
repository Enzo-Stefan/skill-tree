import type { Tree } from "../types";

// A link to one skill, e.g. https://host/?tree=football&skill=ps3. The params go in the query, not the # part:
// Google sign-in comes back with its tokens in the # part.

const SKILL_PARAM = "skill";
const TREE_PARAM = "tree";

export function skillFromSearch(trees: Tree[], search: string): { tree: Tree; skillId: string } | null {
  const params = new URLSearchParams(search);
  const skillId = params.get(SKILL_PARAM);
  if (!skillId) return null;
  const treeId = params.get(TREE_PARAM);
  const named = treeId ? trees.find((t) => t.id === treeId && t.skills.some((s) => s.id === skillId)) : undefined;
  if (named) return { tree: named, skillId };
  for (const tree of trees) {
    if (tree.skills.some((s) => s.id === skillId)) return { tree, skillId };
  }
  return null;
}

export function skillUrl(pageHref: string, skillId: string, treeId?: string): string {
  const url = new URL(pageHref);
  url.search = "";
  url.hash = "";
  if (treeId) url.searchParams.set(TREE_PARAM, treeId);
  url.searchParams.set(SKILL_PARAM, skillId);
  return url.toString();
}

export function withoutSkillParam(pageHref: string): string {
  const url = new URL(pageHref);
  url.searchParams.delete(TREE_PARAM);
  url.searchParams.delete(SKILL_PARAM);
  return url.toString();
}
