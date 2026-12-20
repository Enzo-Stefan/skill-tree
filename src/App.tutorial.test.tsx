// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { weights } from "./data/weights";
import { saveProgress } from "./lib/progress";
import { TUTORIAL_KEY } from "./lib/tutorial";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};

// Accounts off unless a test turns them on to get the welcome dialog.
const accounts = vi.hoisted(() => ({ configured: false, userId: null as string | null, rows: [] as Record<string, unknown>[] }));
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    configured: accounts.configured,
    account: accounts.userId ? { id: accounts.userId, name: "Player", email: null, avatarUrl: null } : null,
    loading: false,
    signInWithGoogle: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
  }),
}));
vi.mock("./auth/client", () => {
  const from = (table: string) => {
    let treeId: string | null = null;
    const rows = () => (table === "progress" ? accounts.rows.filter((r) => treeId === null || r.tree_id === treeId) : []);
    const query: Record<string, unknown> = {
      select: () => query,
      eq: (column: string, value: string) => {
        if (column === "tree_id") treeId = value;
        return query;
      },
      order: () => query,
      limit: () => query,
      maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
      upsert: async () => ({ error: null }),
      insert: async () => ({ error: null }),
      then: (done: (value: unknown) => unknown, failed?: (reason: unknown) => unknown) => Promise.resolve({ data: rows(), error: null }).then(done, failed),
    };
    return query;
  };
  const client = { from, rpc: async () => ({ data: null, error: null }) };
  return { accountsConfigured: true, mayHaveSession: () => false, loadSupabase: async () => client };
});

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
});

let phone = false;
beforeEach(() => {
  store.clear();
  phone = false;
  accounts.configured = false;
  accounts.userId = null;
  accounts.rows = [];
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 700px"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
});
afterEach(cleanup);

const tour = () => document.querySelector<HTMLElement>(".tour-card");
const title = () => tour()!.querySelector("h2")!.textContent;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
function press(name: string) {
  click(name);
  // Focus stays in the card while it is open, whatever the screen behind does.
  expect(tour()!.contains(document.activeElement)).toBe(true);
}
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 50))));
function signIn(rows: Record<string, unknown>[]) {
  accounts.configured = true;
  accounts.userId = "u1";
  accounts.rows = rows;
}
const row = (treeId: string, done: string[]) => ({ tree_id: treeId, done, player_level: null, player_step: 1, practice_days: [] });
function reset() {
  click(t.tabs.menu);
  click(t.tabs.settings);
  click(new RegExp(`^${t.settings.reset}`));
  click(new RegExp(`^${t.header.resetConfirm}`));
  fireEvent.click(document.querySelector('.tabbar [data-tab="train"]')!);
}
const steps = t.tour.steps;
const saved = () => [...store].filter(([key]) => key !== TUTORIAL_KEY).sort();

describe("Tutorial", () => {
  it.each([false, true])("walks the real screens without changing player data (phone: %s)", (isPhone) => {
    phone = isPhone;
    render(<App />);
    const before = saved();
    const entries = window.history.length;
    expect(title()).toBe(steps.area.title);
    expect(document.activeElement?.textContent).toBe(t.tour.next);
    expect(screen.queryByRole("button", { name: t.tour.back })).toBeNull();
    press(t.tour.next);
    expect(title()).toBe(steps.part.title);
    expect(document.querySelector(".chooser-title")!.textContent).toBe(t.chooser.partTitle);
    press(t.tour.next);
    expect(title()).toBe(steps.skill.title);
    expect(document.querySelector(".panel .drill")).not.toBeNull();
    press(t.tour.next);
    expect(title()).toBe(steps.test.title);
    expect(document.querySelector(".panel .test")).not.toBeNull();
    press(t.tour.back);
    expect(title()).toBe(steps.skill.title);
    press(t.tour.next);
    press(t.tour.next);
    expect(title()).toBe(steps.settings.title);
    expect(document.querySelectorAll('.tabbar [data-tab="progress"]')).toHaveLength(0);
    expect(document.querySelectorAll('.tabbar [data-tab="menu"]')).toHaveLength(1);
    click(t.tour.done);
    expect(tour()).toBeNull();
    expect(document.querySelector(".chooser-title")!.textContent).toBe(t.chooser.areaTitle);
    expect(screen.queryByRole("dialog", { name: t.levelPicker.title })).toBeNull();
    expect(saved()).toEqual(before);
    expect(window.history.length).toBe(entries);
  });

  it("is skipped with Escape and not shown again", () => {
    render(<App />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(tour()).toBeNull();
    expect(store.get(TUTORIAL_KEY)).toBe("1");
    cleanup();
    render(<App />);
    expect(tour()).toBeNull();
  });

  it("can be skipped with the button on a later step", () => {
    render(<App />);
    press(t.tour.next);
    click(t.tour.skip);
    expect(tour()).toBeNull();
    expect(document.querySelector(".chooser-title")!.textContent).toBe(t.chooser.areaTitle);
  });

  it("is not shown to a player with saved progress, but replays from Settings", () => {
    saveProgress(football.id, new Set([football.skills[0].id]));
    render(<App />);
    expect(tour()).toBeNull();
    click(t.tabs.menu);
    click(t.tabs.settings);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${t.settings.tutorial}`) }));
    expect(title()).toBe(steps.area.title);
  });

  it("waits for the welcome dialog to close", () => {
    accounts.configured = true;
    render(<App />);
    expect(tour()).toBeNull();
    press(t.signIn.skip);
    expect(title()).toBe(steps.area.title);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("is shown to a signed-in player whose account has nothing saved", async () => {
    signIn([]);
    render(<App />);
    expect(tour()).toBeNull();
    await waitFor(() => expect(tour()).not.toBeNull());
  });

  it("does not start the first-visit tour after a replay that began before the account check finished", async () => {
    signIn([]);
    render(<App />);
    click(t.tabs.menu);
    click(t.tabs.settings);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${t.settings.tutorial}`) }));
    for (let i = 0; i < 10 && tour(); i++) fireEvent.click(tour()!.querySelector<HTMLButtonElement>(".btn.primary")!);
    expect(tour()).toBeNull();
    await settle();
    await settle();
    expect(tour()).toBeNull();
  });

  it("does not start while another area is loading", async () => {
    signIn([]);
    render(<App />);
    fireEvent.click(document.querySelectorAll<HTMLElement>(".chooser-card")[1]);
    expect(window.history.state.train).toMatchObject({ tree: weights.id });
    await settle();
    await settle();
    expect(tour()).toBeNull();
    expect(store.has(TUTORIAL_KEY)).toBe(false);
  });

  it.each([
    ["the open area", football],
    ["the other area", weights],
  ])("stays off when the account has progress in %s", async (_, tree) => {
    signIn([row(tree.id, [tree.skills[0].id])]);
    render(<App />);
    if (tree === football)
      await waitFor(() => expect(document.querySelector(".chooser-continue")).not.toBeNull());
    await settle();
    expect(tour()).toBeNull();
  });

  it("does not come back after Reset for a player with progress", async () => {
    signIn([row(football.id, [football.skills[0].id])]);
    render(<App />);
    await waitFor(() => expect(document.querySelector(".chooser-continue")).not.toBeNull());
    await settle();
    reset();
    await settle();
    expect(document.querySelector(".chooser-continue")).toBeNull();
    expect(tour()).toBeNull();
  });

  it("does not come back after Reset once it was seen", () => {
    render(<App />);
    click(t.tour.skip);
    reset();
    expect(tour()).toBeNull();
  });

  it("keeps Tab inside the card", () => {
    render(<App />);
    const buttons = within(tour()!).getAllByRole("button");
    buttons[buttons.length - 1].focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  });

  it("closes with Escape while the phone sheet is open behind it", () => {
    phone = true;
    render(<App />);
    press(t.tour.next);
    press(t.tour.next);
    expect(document.querySelector(".panel .drill")).not.toBeNull();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(tour()).toBeNull();
    expect(document.querySelector(".chooser-title")!.textContent).toBe(t.chooser.areaTitle);
  });

  it("stays off a shared skill link", () => {
    window.history.replaceState(null, "", `/?skill=${football.skills[0].id}&tree=${football.id}`);
    render(<App />);
    expect(tour()).toBeNull();
    expect(store.has(TUTORIAL_KEY)).toBe(false);
  });
});
