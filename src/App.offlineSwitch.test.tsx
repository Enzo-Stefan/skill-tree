// @vitest-environment jsdom
// The whole app: A's progress that never reached the account is still there after B has used the device.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { football } from "./data/football";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};

const server = vi.hoisted(() => ({ user: "u1", saveFails: false, progress: new Map<string, Record<string, unknown>>() }));
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    configured: true,
    account: { id: server.user, name: "Player", email: null, avatarUrl: null },
    loading: false,
    signInWithGoogle: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
  }),
}));
vi.mock("./auth/client", () => {
  const from = (table: string) => {
    let user = "";
    const query: Record<string, unknown> = {
      select: () => query,
      eq: (column: string, value: string) => {
        if (column === "user_id") user = value;
        return query;
      },
      order: () => query,
      limit: () => query,
      range: () => query,
      maybeSingle: async () => ({ data: table === "progress" ? (server.progress.get(user) ?? null) : null, error: null }),
      upsert: async (row: Record<string, unknown>) => {
        if (table !== "progress") return { error: null };
        if (server.saveFails) return { error: { message: "offline" } };
        server.progress.set(row.user_id as string, row);
        return { error: null };
      },
      insert: async () => ({ error: null }),
      then: (done: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(done),
    };
    return query;
  };
  const client = { from, rpc: async () => ({ data: null, error: null }) };
  return { accountsConfigured: true, mayHaveSession: () => false, loadSupabase: async () => client };
});

const row = (user: string, days: string[]) => ({ user_id: user, tree_id: football.id, done: ["root"], player_level: football.playerLevels![0].id, player_step: 1, practice_days: days });
const days = (user: string) => server.progress.get(user)?.practice_days;

/** Signing in reloads the page, so each account gets a fresh App on the same storage. */
async function visit(user: string) {
  cleanup();
  server.user = user;
  render(<App />);
  await act(async () => void (await vi.advanceTimersByTimeAsync(1000)));
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T12:00:00Z") });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  localStorage.clear();
  localStorage.setItem("skill-tree:tutorial-seen", "1");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  server.saveFails = false;
  server.progress.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("syncs A's unsaved training day when A comes back, and never gives it to B", async () => {
  server.progress.set("u1", row("u1", []));
  server.progress.set("u2", row("u2", []));
  await visit("u1");
  cleanup();
  // What a session ending with a failed save leaves behind.
  localStorage.setItem(`skill-tree:${football.id}:practice-days`, JSON.stringify(["2026-12-27"]));
  localStorage.setItem(`skill-tree:${football.id}:unsaved`, "1");
  server.saveFails = true;
  await visit("u1");
  expect(days("u1")).toEqual([]);
  server.saveFails = false;
  await visit("u2");
  expect(days("u2")).toEqual([]);
  await visit("u1");
  expect(days("u1")).toEqual(["2026-12-27"]);
  expect(days("u2")).toEqual([]);
});
