import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { STORY_HEIGHT, STORY_WIDTH, albumPageStats, drawAlbumPageImage, drawStickerCardImage, stickerCardStats } from "./albumShareImage";

function mockContext() {
  const text: string[] = [];
  const target: Record<string, unknown> = { fillStyle: "", font: "10px sans-serif", measureText: (s: string) => ({ width: s.length * 6 }), fillText: (s: string) => text.push(s) };
  const ctx = new Proxy(target, {
    get: (t, k: string) => (k in t ? t[k] : k === "createRadialGradient" || k === "createConicGradient" ? () => ({ addColorStop() {} }) : () => {}),
    set: (t, k: string, v) => ((t[k] = v), true),
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, text };
}

const branch = football.branches[0]!;
const inBranch = football.skills.filter((s) => s.branch === branch.id);
const done = new Set(inBranch.slice(0, 2).map((s) => s.id));
const tiers = new Map([[inBranch[0]!.id, "gold" as const]]);

describe("story images", () => {
  it("is 9:16", () => {
    expect(STORY_WIDTH / STORY_HEIGHT).toBeCloseTo(9 / 16);
  });

  it("makes a sticker card only for a passed skill", () => {
    expect(stickerCardStats(football, done, inBranch[0]!.id, tiers, "x")?.card.tier).toBe("gold");
    expect(stickerCardStats(football, new Set(), inBranch[0]!.id, tiers, "x")).toBeNull();
  });

  it("builds a page with one slot per branch skill and counts the passed ones", () => {
    const page = albumPageStats(football, done, branch.id, tiers, "x")!;
    expect(page.slots).toHaveLength(inBranch.length);
    expect(page.done).toBe(2);
    expect(page.slots.filter((s) => s.state === "locked").length).toBeGreaterThan(0);
  });

  it("draws the skill name and the site", () => {
    const { ctx, text } = mockContext();
    drawStickerCardImage(ctx, stickerCardStats(football, done, inBranch[0]!.id, tiers, "example.app")!);
    expect(text).toContain(inBranch[0]!.name);
    expect(text).toContain("example.app");
  });

  it("draws every slot's name on the page", () => {
    const { ctx, text } = mockContext();
    drawAlbumPageImage(ctx, albumPageStats(football, done, branch.id, tiers, "example.app")!);
    for (const s of inBranch) expect(text).toContain(s.name);
  });
});
