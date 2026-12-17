// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { addOwn, claimOwn, fetchOwn, liveOwn, mergeOwn, pushOwn, ownXp, ownXpEvents, removeAllOwn, removeOwn, withOwnXp, type OwnAchievement } from "./ownAchievements";
import type { XpState } from "./useXp";

const NOW = "2026-12-14T10:00:00.000Z";
const id = (n: number) => `entry-${String(n).padStart(4, "0")}`;
const many = (count: number, from = 0) => Array.from({ length: count }, (_, i) => i + from).reduce<OwnAchievement[]>((items, n) => addOwn(items, `T${n}`, "D", id(n), NOW), []);

describe("own achievements", () => {
  it("needs a title and a description and clips both fields", () => {
    expect(addOwn([], "T", "  \n ", id(1), NOW)).toEqual([]);
    expect(addOwn([], "   ", "d", id(1), NOW)).toEqual([]);
    const [item] = addOwn([], "a".repeat(90), "b".repeat(300), id(1), NOW);
    expect(item!.title).toHaveLength(60);
    expect(item!.description).toHaveLength(200);
  });

  it("keeps a saved entry that has no description", () => {
    const old = { id: id(1), title: "Old", description: "", createdAt: NOW, deleted: false };
    expect(mergeOwn([old], [])).toEqual([old]);
  });

  it("pays 50 XP for at most 10 entries", () => {
    expect(ownXp(many(1))).toBe(50);
    expect(ownXp(many(14))).toBe(500);
  });

  it("cannot be farmed by deleting and adding again", () => {
    let items = many(10);
    for (let i = 100; i < 130; i++) {
      items = removeOwn(items, liveOwn(items)[0]!.id);
      items = addOwn(items, "again", "D", id(i), NOW);
      expect(ownXp(items)).toBe(500);
    }
    expect(new Set(ownXpEvents(items).map((e) => e.key)).size).toBe(10);
  });

  it("stays under the cap when two devices are merged", () => {
    expect(ownXp(mergeOwn(many(10), many(10, 50)))).toBe(500);
  });

  it("keeps a deletion whichever copy is merged first", () => {
    const before = many(2);
    const after = removeOwn(before, id(0));
    expect(liveOwn(mergeOwn(before, after)).map((i) => i.id)).toEqual([id(1)]);
    expect(liveOwn(mergeOwn(after, before)).map((i) => i.id)).toEqual([id(1)]);
    expect(liveOwn(removeAllOwn(before))).toEqual([]);
  });

  it("adds its XP to the shown total and level only", () => {
    const xp = { total: 60, events: [] } as unknown as XpState;
    const shown = withOwnXp(xp, many(2));
    expect(shown.total).toBe(160);
    expect(shown.level.level).toBe(2);
    expect(shown.events).toBe(xp.events);
  });

  it("asks for live rows before deleted ones, so the row limit never drops a live entry", async () => {
    const orders: unknown[] = [];
    const query = {
      select: () => query,
      eq: () => query,
      order: (column: string, options: unknown) => (orders.push([column, options]), query),
      range: async () => ({ data: [], error: null }),
    };
    await fetchOwn({ from: () => query } as unknown as Parameters<typeof fetchOwn>[0], "football");
    expect(orders).toEqual([
      ["deleted", { ascending: true }],
      ["created_at", { ascending: false }],
      ["id", { ascending: true }],
    ]);
  });

  it("reads every page of rows until the last one is short", async () => {
    const row = (n: number) => ({ id: `entry-${String(n).padStart(5, "0")}`, title: "Cup", description: "", created_at: "2026-12-01T10:00:00.000Z", deleted: false });
    const ranges: number[][] = [];
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      range: async (a: number, b: number) => (ranges.push([a, b]), { data: Array.from({ length: ranges.length === 1 ? 1000 : 3 }, (_, n) => row(a + n)), error: null }),
    };
    const got = await fetchOwn({ from: () => query } as unknown as Parameters<typeof fetchOwn>[0], "football");
    expect(ranges).toEqual([[0, 999], [1000, 1999]]);
    expect(got).toHaveLength(1003);
  });

  it("sends a long list to the server in batches of 500", async () => {
    const calls: number[] = [];
    const client = { rpc: async (_: string, args: { p_items: unknown[] }) => (calls.push(args.p_items.length), { error: null }) };
    await pushOwn(client as unknown as Parameters<typeof pushOwn>[0], "football", Array.from({ length: 1200 }, (_, n) => ({ id: id(n), title: "Cup", description: "", createdAt: NOW, deleted: true })));
    expect(calls).toEqual([500, 500, 200]);
  });

  it("does not hand one account's entries to another", () => {
    const mine = claimOwn("football", { owner: null, items: many(1) }, "a");
    expect(mine.items).toHaveLength(1);
    expect(claimOwn("football", mine, "b").items).toEqual([]);
    expect(claimOwn("football", { owner: "b", items: [] }, "a").items).toHaveLength(1);
  });
});
