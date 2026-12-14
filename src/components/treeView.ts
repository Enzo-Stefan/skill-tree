import type { Celebration } from "../lib/celebration";
import type { Skill, Tree } from "../types";
import { skillState } from "../lib/progress";
import { inUnlockOrder } from "./nextUp";


export interface Edge {
  from: string;
  to: string;
}

export function treeEdges(tree: Tree): Edge[] {
  return tree.skills.flatMap((s) => s.requires.map((from) => ({ from, to: s.id })));
}

export function branchFocusSkill(tree: Tree, branchId: string, done: Set<string>): Skill | null {
  const skills = inUnlockOrder(tree.skills.filter((s) => s.branch === branchId));
  return skills.find((s) => skillState(s, done) !== "done") ?? skills[skills.length - 1] ?? null;
}

export interface Point {
  x: number;
  y: number;
}

export function connectorPath(from: Point, to: Point): string {
  const round = (n: number) => Math.round(n * 10) / 10;
  if (Math.abs(from.x - to.x) < 1) return `M ${round(from.x)} ${round(from.y)} L ${round(to.x)} ${round(to.y)}`;
  const lift = Math.abs(from.y - to.y) / 2;
  return `M ${round(from.x)} ${round(from.y)} C ${round(from.x)} ${round(from.y - lift)}, ${round(to.x)} ${round(to.y + lift)}, ${round(to.x)} ${round(to.y)}`;
}

export interface GridSpot {
  column: number;
  span: number;
  row: number;
}

export interface TreeGrid {
  spots: Map<string, GridSpot>;
  columns: number;
  rows: number;
  bands: Map<string, { column: number; span: number }>;
}

export function treeGrid(tree: Tree): TreeGrid {
  const isFinal = (s: Skill) => s.branch === null && s.requires.length > 0;
  const inBranches = tree.skills.filter((s) => !isFinal(s));
  const topTier = Math.max(0, ...inBranches.map((s) => s.row));
  const spots = new Map<string, GridSpot>();
  for (const s of tree.skills) {
    const wide = s.branch === null;
    spots.set(s.id, {
      column: Math.round(s.x * 2) + 1 - (wide ? 1 : 0),
      span: wide ? 4 : 2,
      row: isFinal(s) ? 1 : 3 + (topTier - s.row),
    });
  }
  const bands = new Map<string, { column: number; span: number }>();
  for (const b of tree.branches) {
    const own = tree.skills.filter((s) => s.branch === b.id).map((s) => spots.get(s.id)!);
    if (own.length === 0) continue;
    const first = Math.min(...own.map((o) => o.column));
    const last = Math.max(...own.map((o) => o.column + o.span - 1));
    bands.set(b.id, { column: first, span: last - first + 1 });
  }
  const spotList = [...spots.values()];
  return {
    spots,
    columns: Math.max(1, ...spotList.map((o) => o.column + o.span - 1)),
    rows: Math.max(3, ...spotList.map((o) => o.row)),
    bands,
  };
}

export function revealTarget(unlocked: Skill[]): Skill | null {
  return inUnlockOrder(unlocked)[0] ?? null;
}

export const TREE_PANEL_ID = "tree-panel";

export type Effect = "done" | "unlock";

export function celebrationEffects(celebration: Celebration | null): Map<string, Effect> {
  if (!celebration) return new Map();
  return new Map<string, Effect>([[celebration.skillId, "done"], ...celebration.unlocked.map((id): [string, Effect] => [id, "unlock"])]);
}
