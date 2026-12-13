import type { Tree } from "../types";
import type { MasteryTier } from "../lib/xp";
import { FOIL_FILL } from "./mastery";
import { BG, BODY, FG, FG_2, FG_FAINT, GLOW, GLOW_CLEAR, TIER_BRONZE, TIER_GOLD, TIER_SILVER, mutedBranchColor } from "./shareImage";
import { fitText } from "./cardShareImage";
import { t } from "../i18n";

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

const EDGE = "rgba(11, 12, 14, 0.6)";
const FOIL: Record<MasteryTier, string> = { bronze: TIER_BRONZE, silver: TIER_SILVER, gold: TIER_GOLD };

export interface CardSlot {
  number: number;
  name: string;
  color: string;
  state: "done" | "available" | "locked";
  tier?: MasteryTier;
}

export interface StickerCardStats {
  card: CardSlot;
  branchName: string;
  branchDone: number;
  branchTotal: number;
  site: string;
}

export interface AlbumPageStats {
  branchName: string;
  color: string;
  slots: CardSlot[];
  done: number;
  site: string;
}

/** The card to share: a passed skill, stuck into its slot in its branch's page. */
export function stickerCardStats(tree: Tree, done: Set<string>, skillId: string, tiers: Map<string, MasteryTier>, site: string): StickerCardStats | null {
  const skill = tree.skills.find((s) => s.id === skillId);
  const branch = tree.branches.find((b) => b.id === skill?.branch);
  if (!skill || !branch || !done.has(skill.id)) return null;
  const inBranch = tree.skills.filter((s) => s.branch === branch.id);
  return {
    card: { number: tree.skills.indexOf(skill) + 1, name: skill.name, color: branch.color, state: "done", tier: tiers.get(skill.id) },
    branchName: branch.name,
    branchDone: inBranch.filter((s) => done.has(s.id)).length,
    branchTotal: inBranch.length,
    site,
  };
}

/** One branch's page: its cards in order, passed ones stuck in, the rest blank outlines. */
export function albumPageStats(tree: Tree, done: Set<string>, branchId: string, tiers: Map<string, MasteryTier>, site: string): AlbumPageStats | null {
  const branch = tree.branches.find((b) => b.id === branchId);
  if (!branch) return null;
  const skills = tree.skills.filter((s) => s.branch === branch.id).sort((a, b) => b.row - a.row || a.x - b.x);
  const slots = skills.map<CardSlot>((s) => ({
    number: tree.skills.indexOf(s) + 1,
    name: s.name,
    color: branch.color,
    state: done.has(s.id) ? "done" : s.requires.every((id) => done.has(id)) ? "available" : "locked",
    tier: tiers.get(s.id),
  }));
  return { branchName: branch.name, color: branch.color, slots, done: slots.filter((s) => s.state === "done").length, site };
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function background(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  const glow = ctx.createRadialGradient(STORY_WIDTH / 2, 0, 0, STORY_WIDTH / 2, 0, STORY_HEIGHT * 0.7);
  glow.addColorStop(0, GLOW);
  glow.addColorStop(1, GLOW_CLEAR);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  ctx.textBaseline = "alphabetic";
}

function footer(ctx: CanvasRenderingContext2D, site: string): void {
  ctx.textAlign = "center";
  ctx.fillStyle = FG_2;
  ctx.font = `400 32px ${BODY}`;
  ctx.fillText(site, STORY_WIDTH / 2, STORY_HEIGHT - 120);
}

/** The figure stand-in, until the real silhouettes exist. */
function silhouette(ctx: CanvasRenderingContext2D, cx: number, cy: number, h: number): void {
  const u = h / 32;
  ctx.beginPath();
  ctx.arc(cx, cy - 10 * u, 4 * u, 0, Math.PI * 2);
  ctx.fill();
  roundedRect(ctx, cx - 6 * u, cy - 4 * u, 12 * u, 13 * u, 4 * u);
  ctx.fill();
  roundedRect(ctx, cx - 5 * u, cy + 7 * u, 4 * u, 12 * u, 1.5 * u);
  ctx.fill();
  roundedRect(ctx, cx + 1 * u, cy + 7 * u, 4 * u, 12 * u, 1.5 * u);
  ctx.fill();
}

/** Draws one card face at x, y. The foil edge fills clockwise from the bottom with the mastery tier. */
function card(ctx: CanvasRenderingContext2D, slot: CardSlot, x: number, y: number, w: number): void {
  const h = (w * 4) / 3;
  const r = w * 0.09;
  const ink = mutedBranchColor(slot.color);
  roundedRect(ctx, x, y, w, h, r);
  if (slot.state === "done") {
    ctx.fillStyle = "#15171a";
    ctx.fill();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = Math.max(2, w * 0.012);
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.fillStyle = ink;
    silhouette(ctx, x + w / 2, y + h * 0.43, h * 0.46);
    if (slot.tier && typeof ctx.createConicGradient === "function") {
      const fill = FOIL_FILL[slot.tier];
      const gap = Math.max(4, w * 0.02);
      const grad = ctx.createConicGradient(Math.PI / 2, x + w / 2, y + h / 2);
      grad.addColorStop(0, FOIL[slot.tier]);
      grad.addColorStop(fill, FOIL[slot.tier]);
      grad.addColorStop(Math.min(1, fill + 0.0001), "rgba(0, 0, 0, 0)");
      roundedRect(ctx, x - gap, y - gap, w + 2 * gap, h + 2 * gap, r + gap);
      ctx.lineWidth = Math.max(4, w * 0.024);
      ctx.strokeStyle = EDGE;
      ctx.stroke();
      ctx.strokeStyle = grad;
      ctx.stroke();
    }
  } else {
    ctx.lineWidth = Math.max(2, w * 0.01);
    ctx.setLineDash([w * 0.05, w * 0.05]);
    ctx.strokeStyle = FG_FAINT;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = FG_2;
  ctx.font = `700 ${Math.round(w * 0.085)}px ${BODY}`;
  ctx.fillText(String(slot.number), x + w / 2, y + h - w * 0.07);
}

export function drawStickerCardImage(ctx: CanvasRenderingContext2D, stats: StickerCardStats): void {
  background(ctx);
  ctx.textAlign = "center";
  ctx.fillStyle = FG_2;
  const header = fitText(ctx, stats.branchName.toUpperCase(), STORY_WIDTH - 180, 600, 40);
  ctx.fillText(header, STORY_WIDTH / 2, 260);
  ctx.font = `500 34px ${BODY}`;
  ctx.fillText(t.tree.branchCount(stats.branchDone, stats.branchTotal), STORY_WIDTH / 2, 316);

  const w = 600;
  const x = (STORY_WIDTH - w) / 2;
  const y = 440;
  ctx.save();
  ctx.translate(STORY_WIDTH / 2, y + (w * 2) / 3);
  ctx.rotate(-0.035);
  ctx.translate(-STORY_WIDTH / 2, -(y + (w * 2) / 3));
  ctx.shadowColor = "rgba(11, 12, 14, 0.8)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  card(ctx, stats.card, x, y, w);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = FG;
  ctx.fillText(fitText(ctx, stats.card.name, STORY_WIDTH - 180, 700, 72), STORY_WIDTH / 2, y + (w * 4) / 3 + 150);
  footer(ctx, stats.site);
}

export function drawAlbumPageImage(ctx: CanvasRenderingContext2D, stats: AlbumPageStats): void {
  background(ctx);
  ctx.textAlign = "left";
  ctx.fillStyle = FG;
  ctx.fillText(fitText(ctx, stats.branchName.toUpperCase(), STORY_WIDTH - 180, 700, 72), 90, 250);
  ctx.fillStyle = FG_2;
  ctx.font = `500 38px ${BODY}`;
  ctx.fillText(t.tree.branchCount(stats.done, stats.slots.length), 90, 312);

  const cols = 3;
  const gap = 48;
  const w = (STORY_WIDTH - 180 - gap * (cols - 1)) / cols;
  const rowH = (w * 4) / 3 + 90;
  stats.slots.forEach((slot, i) => {
    const x = 90 + (i % cols) * (w + gap);
    const y = 400 + Math.floor(i / cols) * rowH;
    card(ctx, slot, x, y, w);
    ctx.textAlign = "center";
    ctx.fillStyle = slot.state === "locked" ? FG_2 : FG;
    ctx.fillText(fitText(ctx, slot.name, w, 600, 30), x + w / 2, y + (w * 4) / 3 + 52);
  });
  footer(ctx, stats.site);
}

async function render(draw: (ctx: CanvasRenderingContext2D) => void): Promise<Blob> {
  try {
    await Promise.all([document.fonts.load(`700 72px ${BODY}`), document.fonts.load(`600 40px ${BODY}`)]);
  } catch {
    // The font stack's fallbacks still draw fine.
  }
  const canvas = document.createElement("canvas");
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(t.share.cantDraw);
  draw(ctx);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(t.share.imageFailed))), "image/png"));
}

export const renderStickerCardImage = (stats: StickerCardStats) => render((ctx) => drawStickerCardImage(ctx, stats));
export const renderAlbumPageImage = (stats: AlbumPageStats) => render((ctx) => drawAlbumPageImage(ctx, stats));
