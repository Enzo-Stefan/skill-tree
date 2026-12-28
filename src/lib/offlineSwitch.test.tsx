// @vitest-environment jsdom
// A player's unsynced progress must survive another account using the same device, and must never reach that account.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { football } from "../data/football";
import { emptyProgress, type SavedProgress } from "./cloud";
import { loadProgress, savePlayerLevel, saveProgress } from "./progress";
import { syncedAccount } from "./sync";
import { useCloudSync } from "./useCloudSync";
import { useXp } from "./useXp";
import { useRatings } from "./useRatings";
import { saveSnapshots } from "./ratingHistory";
import { dropKept, loadKept } from "./kept";

const T = football.id;
const levels = football.playerLevels!;
type Row = Record<string, unknown>;
const server = vi.hoisted(() => ({
  progress: new Map<string, Record<string, unknown>>(),
  xp: new Map<string, Map<string, Record<string, unknown>>>(),
  ratings: new Map<string, Map<string, Record<string, unknown>>>(),
  /** Who the client is signed in as; row level security answers for that account only. */
  session: "A",
  loadFails: false,
  saveFails: false,
  /** Fails only the XP and rating reads. */
  ledgerFails: false,
  /** Holds back the XP and rating reads, so a tab can be opened while another is still syncing. */
  gate: Promise.resolve(),
}));

vi.mock("../auth/client", () => {
  const offline = { error: { message: "offline" } };
  const from = (table: string) => {
    let user = "";
    const rows = () => [...((table === "xp_events" ? server.xp : server.ratings).get(server.session)?.values() ?? [])];
    const query: Record<string, unknown> = {
      select: () => query,
      order: () => query,
      eq: (column: string, value: string) => {
        if (column === "user_id") user = value;
        return query;
      },
      limit: async () => {
        const data = () => rows();
        await server.gate;
        return server.ledgerFails ? { data: null, ...offline } : { data: data(), error: null };
      },
      maybeSingle: async () => (server.loadFails ? { data: null, ...offline } : { data: server.progress.get(user) ?? null, error: null }),
      upsert: async (value: Record<string, unknown>) => {
        if (server.saveFails || value.user_id !== server.session) return offline;
        server.progress.set(value.user_id as string, value);
        return { error: null };
      },
    };
    return query;
  };
  const rpc = async (name: string, args: Record<string, unknown>) => {
    if (server.saveFails) return { error: { message: "offline" } };
    const [store, list, key] = name === "save_xp_events" ? [server.xp, args.p_events, "event_key"] as const : [server.ratings, args.p_snapshots, "week"] as const;
    const mine = store.get(server.session) ?? new Map<string, Record<string, unknown>>();
    for (const e of list as Record<string, unknown>[]) mine.set(String(e[key] ?? e.key), "key" in e ? { ...e, event_key: e.key } : e);
    store.set(server.session, mine);
    return { error: null };
  };
  return { loadSupabase: vi.fn(async () => ({ from, rpc })) };
});

const toRow = (userId: string, p: Partial<SavedProgress>): Row => {
  const full = { ...emptyProgress(), ...p };
  return {
    user_id: userId,
    tree_id: T,
    done: full.done,
    player_level: full.playerLevel,
    player_step: full.playerStep,
    practice_days: full.practiceDays,
    streak_since: full.streak.since,
    streak_asked_week: full.streak.askedWeek,
    lift_log: full.liftLog,
    results: full.results,
    sessions: full.sessions,
  };
};
const rowDone = (user: string) => [...((server.progress.get(user)?.done as string[]) ?? [])].sort();
const xpKeys = (user: string) => [...(server.xp.get(user)?.keys() ?? [])];
const tick = () => act(async () => void (await vi.advanceTimersByTimeAsync(900)));
const reload = vi.fn();

/**
 * One tab of the app: the progress is read from storage when it opens (as after a sign-in reload), lives in
 * memory, and is written back when it changes.
 */
function openTab(userId: string | null, withXp = false) {
  const start = { userId, progress: { ...emptyProgress(), done: [...loadProgress(football)] } };
  let current = start;
  const hook = renderHook(
    (props: typeof start) => {
      const apply = (p: SavedProgress) => {
        current = { ...current, progress: p };
        saveProgress(T, new Set(p.done));
        queueMicrotask(() => act(() => hook.rerender(current)));
      };
      const cloud = useCloudSync({ tree: football, ...props, apply, onMessage: vi.fn(), reload });
      const done = new Set(props.progress.done);
      const xp = useXp(football, withXp ? props.userId : null, cloud.status, done, props.progress.practiceDays);
      useRatings(football, withXp ? props.userId : null, cloud.status, done, null, 1, "2026-12-28", xp.mastery);
      return { cloud, xp };
    },
    { initialProps: start },
  );
  const set = (next: Partial<typeof start>) => {
    current = { ...current, ...next };
    hook.rerender(current);
  };
  return {
    ...hook,
    shown: () => [...current.progress.done].sort(),
    signIn(id: string | null) {
      if (id) server.session = id;
      set({ userId: id });
    },
    setDone(done: string[]) {
      saveProgress(T, new Set(done));
      set({ progress: { ...current.progress, done } });
    },
  };
}

/** Signing in with Google reloads the page. */
async function visit(userId: string, withXp = false) {
  cleanup();
  server.session = userId;
  const tab = openTab(userId, withXp);
  await tick();
  return tab;
}

/** A passes bc1 and unticks bc2, neither reaches the account, and A is signed out. */
async function unsyncedWork(withXp = false) {
  server.progress.set("A", toRow("A", { done: ["root", "bc2"] }));
  server.progress.set("B", toRow("B", { done: ["root"] }));
  const a = await visit("A", withXp);
  server.saveFails = true;
  a.setDone(["root", "bc1"]);
  await tick();
  return a;
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T12:00:00Z") });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  server.progress.clear();
  server.xp.clear();
  server.ratings.clear();
  server.loadFails = false;
  server.saveFails = false;
  server.ledgerFails = false;
  server.session = "A";
  server.gate = Promise.resolve();
  reload.mockClear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("A's unsynced progress when B uses the same device", () => {
  it("is synced when A signs in again, and never reaches B", async () => {
    await unsyncedWork();
    server.saveFails = false;
    const b = await visit("B");
    expect(b.shown()).toEqual(["root"]);
    const again = await visit("A");
    expect(again.shown()).toEqual(["bc1", "root"]);
    expect(rowDone("A")).toEqual(["bc1", "root"]);
    expect(rowDone("B")).toEqual(["root"]);
  });

  it("is replayed onto what another device saved to A meanwhile", async () => {
    await unsyncedWork();
    server.saveFails = false;
    await visit("B");
    server.progress.set("A", toRow("A", { done: ["root", "bc2", "bc3"] }));
    await visit("A");
    expect(rowDone("A")).toEqual(["bc1", "bc3", "root"]);
  });

  it("stays kept when the save on A's return fails", async () => {
    await unsyncedWork();
    server.saveFails = false;
    await visit("B");
    server.saveFails = true;
    await visit("A");
    server.saveFails = false;
    const again = await visit("A");
    expect(again.shown()).toEqual(["bc1", "root"]);
    expect(rowDone("A")).toEqual(["bc1", "root"]);
    expect(rowDone("B")).toEqual(["root"]);
  });

  it("does not pick up B's changes when B's first load fails and is retried", async () => {
    await unsyncedWork();
    server.saveFails = false;
    server.loadFails = true;
    const b = await visit("B");
    b.setDone(["root", "bc1", "bc3"]);
    server.loadFails = false;
    act(() => void window.dispatchEvent(new Event("online")));
    await tick();
    expect(syncedAccount(T)).toBe("B");
    await visit("A");
    expect(rowDone("A")).toEqual(["bc1", "root"]);
  });

  it("leaves a level the account moved to since on another device", async () => {
    const a = await unsyncedWork();
    savePlayerLevel(T, levels[0]!.id);
    server.saveFails = false;
    await visit("B");
    server.progress.set("A", toRow("A", { done: ["root", "bc2"], playerLevel: levels[1]!.id }));
    await visit("A");
    expect(server.progress.get("A")?.player_level).toBe(levels[1]!.id);
    expect(rowDone("A")).toEqual(["bc1", "root"]);
    a.unmount();
  });

  it("forgets what was kept for a deleted account, and keeps nothing more for it", async () => {
    await unsyncedWork();
    server.saveFails = false;
    await visit("B");
    expect(loadKept(T, "A")).not.toBeNull();
    dropKept("A");
    expect(loadKept(T, "A")).toBeNull();
    localStorage.setItem(`skill-tree:${T}:synced-account`, "A");
    await visit("B");
    expect(loadKept(T, "A")).toBeNull();
  });

  it("keeps nothing for a player with nothing unsynced, so it cannot undo another device's changes", async () => {
    server.progress.set("A", toRow("A", { done: ["root", "bc1"] }));
    server.progress.set("B", toRow("B", { done: ["root"] }));
    await visit("A");
    await visit("B");
    server.progress.set("A", toRow("A", { done: ["root"] }));
    await visit("A");
    expect(rowDone("A")).toEqual(["root"]);
  });

  it("keeps A's XP that never reached the account, and gives none of it to B", async () => {
    const a = await unsyncedWork(true);
    act(() => a.result.current.xp.recordPass("bc1", 1));
    await tick();
    expect(xpKeys("A")).not.toContain("skill:bc1:pass");
    server.saveFails = false;
    await visit("B", true);
    expect(xpKeys("B").filter((k) => k.includes("bc1"))).toEqual([]);
    const again = await visit("A", true);
    expect(server.xp.get("A")?.get("skill:bc1:pass")?.active).toBe(true);
    expect(again.result.current.xp.mastery.bc1).toBe("bronze");
    expect(xpKeys("B").filter((k) => k.includes("bc1"))).toEqual([]);
  });

  it("keeps a week of A's rating history that never reached the account, and gives it to nobody else", async () => {
    await unsyncedWork(true);
    cleanup();
    saveSnapshots(T, [{ week: "2026-12-14", ratings: {}, overall: 50, at: "2026-12-15T00:00:00.000Z" }]);
    server.saveFails = false;
    await visit("B", true);
    expect(server.ratings.get("B")?.has("2026-12-14")).toBeFalsy();
    await visit("A", true);
    expect(server.ratings.get("A")?.has("2026-12-14")).toBe(true);
  });
});

describe("two tabs", () => {
  /** Tab 1 has A's progress in memory. A signs out, B signs in on tab 2, and tab 1 hears of it. */
  async function switchInOtherTab(unsavedByB: boolean, withXp: boolean) {
    server.progress.set("A", toRow("A", { done: ["root", "bc1", "bc2"] }));
    server.progress.set("B", toRow("B", { done: ["root"] }));
    const tab1 = openTab("A", withXp);
    await tick();
    tab1.signIn(null);
    await tick();
    const tab2 = openTab("B", withXp);
    server.session = "B";
    await tick();
    if (unsavedByB) {
      server.saveFails = true;
      tab2.setDone(["root", "bc3"]);
      await tick();
      server.saveFails = false;
    }
    tab1.signIn("B");
    await tick();
    return tab1;
  }

  for (const unsavedByB of [true, false])
    it(`does not merge A's progress or XP into B (B ${unsavedByB ? "has" : "has no"} unsaved changes)`, async () => {
      await switchInOtherTab(unsavedByB, true);
      expect(rowDone("B")).not.toContain("bc1");
      expect(rowDone("B")).not.toContain("bc2");
      expect(xpKeys("B").filter((k) => /bc[12]/.test(k))).toEqual([]);
      expect(reload).toHaveBeenCalled();
    });

  it("gives B none of A's XP or ratings when a tab reloads while the other is still syncing them", async () => {
    server.progress.set("A", toRow("A", { done: ["root", "bc1"], practiceDays: ["2026-12-01"] }));
    server.progress.set("B", toRow("B", { done: ["root"] }));
    await visit("A", true);
    saveSnapshots(T, [{ week: "2026-12-14", ratings: {}, overall: 50, at: "2026-12-15T00:00:00.000Z" }]);
    cleanup();
    let release = () => {};
    server.gate = new Promise<void>((resolve) => (release = resolve));
    server.session = "B";
    openTab("B", true);
    await tick();
    const reloaded = openTab(null, true);
    release();
    await tick();
    reloaded.signIn("B");
    await tick();
    expect(xpKeys("B").filter((k) => k.includes("bc1") || k.includes("2026-12-01"))).toEqual([]);
    expect(server.ratings.get("B")?.has("2026-12-14")).toBeFalsy();
  });

  it("keeps what a newer tab saved when an older tab is first to set the progress aside", async () => {
    server.progress.set("A", toRow("A", { done: ["root"] }));
    server.progress.set("B", toRow("B", { done: ["root"] }));
    const old = openTab("A");
    await tick();
    // A newer tab passes bc1 (saved to the account), then bc2 while offline.
    server.progress.set("A", toRow("A", { done: ["root", "bc1"] }));
    localStorage.setItem(`skill-tree:${T}:account-copy`, JSON.stringify({ userId: "A", progress: { ...emptyProgress(), done: ["root", "bc1"] } }));
    saveProgress(T, new Set(["root", "bc1", "bc2"]));
    localStorage.setItem(`skill-tree:${T}:unsaved`, "1");
    old.signIn(null);
    await tick();
    old.signIn("B");
    await tick();
    await visit("A");
    expect(rowDone("A")).toEqual(["bc1", "bc2", "root"]);
  });

  it("reloads as soon as the other tab changes the account, keeping B's unsaved changes for the reload", async () => {
    server.progress.set("B", toRow("B", { done: ["root"] }));
    server.progress.set("A", toRow("A", { done: ["root", "bc1"] }));
    const tab1 = await visit("A");
    localStorage.setItem(`skill-tree:${T}:synced-account`, "B");
    localStorage.setItem(`skill-tree:${T}:unsaved`, "1");
    saveProgress(T, new Set(["root", "bc3"]));
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: `skill-tree:${T}:synced-account`, newValue: "B" })));
    expect(reload).toHaveBeenCalled();
    tab1.unmount();
    const fresh = await visit("B");
    expect(fresh.shown()).toEqual(["bc3", "root"]);
    expect(rowDone("B")).toEqual(["bc3", "root"]);
  });
});

describe("when a request fails after the account changed", () => {
  const both = () => {
    server.progress.set("A", toRow("A", { done: ["root"] }));
    server.progress.set("B", toRow("B", { done: ["root"] }));
  };

  it("does not add A's XP to the list B left behind when A's XP request fails", async () => {
    both();
    await visit("B", true);
    server.ledgerFails = true;
    const a = await visit("A", true);
    act(() => a.result.current.xp.recordPass("bc1", 1));
    await tick();
    server.ledgerFails = false;
    await visit("B", true);
    expect(xpKeys("B").filter((k) => k.includes("bc1"))).toEqual([]);
    await visit("A", true);
    expect(xpKeys("A")).toContain("mastery:bc1:bronze");
  });

  it("does not give B's taps to A when B's first load fails", async () => {
    both();
    await visit("A");
    server.loadFails = true;
    const b = await visit("B");
    b.setDone(["root", "bc3"]);
    await tick();
    server.loadFails = false;
    const a = await visit("A");
    expect(a.shown()).toEqual(["root"]);
    expect(rowDone("A")).toEqual(["root"]);
  });

  it("brings back A's unsynced work, without B's taps, when B's first load fails", async () => {
    await unsyncedWork();
    server.saveFails = false;
    server.loadFails = true;
    const b = await visit("B");
    b.setDone(["root", "bc1", "bc3"]);
    await tick();
    server.loadFails = false;
    await visit("A");
    expect(rowDone("A")).toEqual(["bc1", "root"]);
  });
});
