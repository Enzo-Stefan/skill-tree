import type { Tree } from "../types";
import { levelInfo } from "../lib/progress";
import { t } from "../i18n";

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;

function tokenColor(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
export const BG = tokenColor("--share-bg", "#0b0d12");
export const FG = tokenColor("--share-fg", "#e7ebf3");
export const FG_2 = tokenColor("--share-fg-2", "#9ba4b5");
export const FG_FAINT = tokenColor("--share-faint", "rgba(200, 215, 240, 0.16)");
export const GLOW = tokenColor("--share-glow", "rgba(150, 175, 230, 0.08)");
export const INK = tokenColor("--share-ink", "#ffffff");
/** Same recipe as --branch-mix and --branch-grey in index.css: a branch colour is this much itself, the rest grey. */
const BRANCH_MIX = 0.55;
const BRANCH_GREY = [0x8c, 0x8c, 0x8c];
export const BODY = '-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/** Mixes a "#rrggbb" branch colour toward grey, as the app does, so the image stays near-monochrome. */
export function mutedBranchColor(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return `rgb(${BRANCH_GREY.join(", ")})`;
  const n = parseInt(m[1], 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return `rgb(${channels.map((c, i) => Math.round(c * BRANCH_MIX + BRANCH_GREY[i] * (1 - BRANCH_MIX))).join(", ")})`;
}

export interface ShareStats {
  title: string;
  rank: string;
  levelName: string | null;
  streak: number | null;
  done: number;
  total: number;
  branches: { name: string; color: string; done: number; total: number }[];
  nodes: { id: string; x: number; row: number; big: boolean; color: string; done: boolean; requires: string[] }[];
  site: string;
}

/** Everything the share image shows, worked out from the player's progress. */
export function shareStats(
  tree: Tree,
  done: Set<string>,
  levelName: string | null,
  streak: number | null,
  site: string,
): ShareStats {
  const colorOf = (branch: string | null) => tree.branches.find((b) => b.id === branch)?.color ?? "#8c8c8c";
  return {
    title: tree.title,
    rank: levelInfo(tree.levels, done.size).current.name,
    levelName,
    streak: levelName ? streak : null,
    done: tree.skills.filter((s) => done.has(s.id)).length,
    total: tree.skills.length,
    branches: tree.branches.map((b) => {
      const skills = tree.skills.filter((s) => s.branch === b.id);
      return { name: b.name, color: b.color, done: skills.filter((s) => done.has(s.id)).length, total: skills.length };
    }),
    nodes: tree.skills.map((s) => ({
      id: s.id,
      x: s.x,
      row: s.row,
      big: Boolean(s.big),
      color: colorOf(s.branch),
      done: done.has(s.id),
      requires: s.requires,
    })),
    site,
  };
}

function drawMiniTree(ctx: CanvasRenderingContext2D, stats: ShareStats, top: number, height: number): void {
  const left = 110;
  const width = SHARE_WIDTH - left * 2;
  const slots = Math.max(...stats.nodes.map((n) => n.x)) + 1;
  const rows = Math.max(...stats.nodes.map((n) => n.row));
  const pos = (n: ShareStats["nodes"][number]) => ({
    x: left + (n.x + 0.5) * (width / slots),
    // Row 0 (the first skill) is at the bottom: the tree grows upward, like in the app (#79).
    y: top + (rows === 0 ? height : height - (n.row / rows) * height),
  });
  const byId = new Map(stats.nodes.map((n) => [n.id, n]));

  for (const child of stats.nodes) {
    for (const parentId of child.requires) {
      const parent = byId.get(parentId);
      if (!parent) continue;
      const a = pos(parent);
      const b = pos(child);
      const lit = parent.done && child.done;
      ctx.strokeStyle = lit ? mutedBranchColor(child.color) : FG_FAINT;
      ctx.lineWidth = lit ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const mid = (a.y + b.y) / 2;
      ctx.bezierCurveTo(a.x, mid, b.x, mid, b.x, b.y);
      ctx.stroke();
    }
  }

  for (const n of stats.nodes) {
    const p = pos(n);
    const r = n.big ? 30 : 17;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    if (n.done) {
      ctx.fillStyle = INK;
      ctx.fill();
    } else {
      ctx.fillStyle = BG;
      ctx.fill();
      ctx.strokeStyle = FG_FAINT;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

/** Draws the share image onto a SHARE_WIDTH x SHARE_HEIGHT canvas. */
export function drawShareImage(ctx: CanvasRenderingContext2D, stats: ShareStats): void {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  const glow = ctx.createRadialGradient(SHARE_WIDTH / 2, 0, 0, SHARE_WIDTH / 2, 0, SHARE_HEIGHT * 0.8);
  glow.addColorStop(0, GLOW);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  ctx.fillStyle = FG_2;
  ctx.font = `600 34px ${BODY}`;
  ctx.fillText(stats.title, 90, 120);

  ctx.fillStyle = INK;
  ctx.font = `700 112px ${BODY}`;
  ctx.fillText(stats.rank.toUpperCase(), 86, 240);

  ctx.fillStyle = FG;
  ctx.font = `600 44px ${BODY}`;
  ctx.fillText(t.share.imageSkills(stats.done, stats.total), 90, 310);

  if (stats.levelName) {
    const streak = stats.streak ? t.share.imageStreak(stats.streak) : "";
    ctx.fillStyle = FG_2;
    ctx.font = `400 36px ${BODY}`;
    ctx.fillText(t.share.imageTraining(stats.levelName, streak), 90, 362);
  }

  drawMiniTree(ctx, stats, 450, 330);

  let y = 880;
  for (const b of stats.branches) {
    ctx.fillStyle = FG;
    ctx.font = `600 30px ${BODY}`;
    ctx.textAlign = "left";
    ctx.fillText(b.name.toUpperCase(), 90, y);
    ctx.textAlign = "right";
    ctx.fillStyle = FG_2;
    ctx.font = `700 28px ${BODY}`;
    ctx.fillText(`${b.done}/${b.total}`, SHARE_WIDTH - 90, y);
    const barY = y + 14;
    const barW = SHARE_WIDTH - 180;
    ctx.fillStyle = FG_FAINT;
    ctx.fillRect(90, barY, barW, 12);
    ctx.fillStyle = mutedBranchColor(b.color);
    ctx.fillRect(90, barY, b.total ? (barW * b.done) / b.total : 0, 12);
    y += 66;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = FG_2;
  ctx.font = `400 30px ${BODY}`;
  ctx.fillText(stats.site, SHARE_WIDTH / 2, SHARE_HEIGHT - 50);
}

/** Renders the share image to a PNG. Waits for the app's fonts so the text matches the app. */
export async function renderShareImage(stats: ShareStats): Promise<Blob> {
  try {
    await Promise.all([document.fonts.load(`700 112px ${BODY}`), document.fonts.load(`600 44px ${BODY}`)]);
  } catch {
    // Fonts are a nicety. The fallbacks in the font stacks still draw fine.
  }
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(t.share.cantDraw);
  drawShareImage(ctx, stats);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(t.share.imageFailed))), "image/png"),
  );
}
