import type { Tree } from "../types";
import { levelInfo, loadProgress } from "./progress";

const ACTIVE_KEY = "skill-tree:active-tree";
const BRANCH_KEY = "skill-tree:active-branch";

export function findTree(trees: Tree[], id: string | null): Tree {
  return trees.find((t) => t.id === id) ?? trees[0];
}

export function activeTree(trees: Tree[]): Tree {
  try {
    return findTree(trees, localStorage.getItem(ACTIVE_KEY));
  } catch {
    return trees[0];
  }
}

export function saveActiveTree(treeId: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, treeId);
  } catch {
    // Storage can be blocked. Then the app opens on the first tree next time.
  }
}

export function activeBranch(tree: Tree): string | null {
  try {
    const id = localStorage.getItem(`${BRANCH_KEY}:${tree.id}`);
    return tree.branches.some((b) => b.id === id) ? id : null;
  } catch {
    return null;
  }
}

export function saveActiveBranch(treeId: string, branchId: string | null): void {
  try {
    if (branchId === null) localStorage.removeItem(`${BRANCH_KEY}:${treeId}`);
    else localStorage.setItem(`${BRANCH_KEY}:${treeId}`, branchId);
  } catch {
    // Storage can be blocked. Then the tree opens on "All" next time.
  }
}

export function switchTree(trees: Tree[], current: Tree, treeId: string, reload: () => void = () => window.location.reload()): boolean {
  if (treeId === current.id || !trees.some((t) => t.id === treeId)) return false;
  saveActiveTree(treeId);
  reload();
  return true;
}

export interface TreeSummary {
  id: string;
  title: string;
  shortName: string;
  tagline: string;
  done: number;
  total: number;
  rank: string;
  active: boolean;
  soon?: boolean;
}

export interface UpcomingTree {
  id: string;
  name: string;
}

export function treeSummaries(trees: Tree[], current: Tree, upcoming: UpcomingTree[] = []): TreeSummary[] {
  const real = trees.map((tree) => {
    const done = loadProgress(tree).size;
    return {
      id: tree.id,
      title: tree.title,
      shortName: tree.shortName ?? tree.title,
      tagline: tree.tagline,
      done,
      total: tree.skills.length,
      rank: levelInfo(tree.levels, done).current.name,
      active: tree.id === current.id,
    };
  });
  const soon = upcoming
    .filter((u) => !trees.some((t) => t.id === u.id))
    .map((u): TreeSummary => ({ id: u.id, title: u.name, shortName: u.name, tagline: "", done: 0, total: 0, rank: "", active: false, soon: true }));
  return [...real, ...soon];
}
