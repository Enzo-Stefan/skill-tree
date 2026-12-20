// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};

const account = vi.hoisted(() => ({
  progress: null as Record<string, unknown> | null,
  card: null as Record<string, unknown> | null,
  releaseProgress: () => {},
  releaseCard: () => {},
  progressGate: Promise.resolve(),
  cardGate: Promise.resolve(),
}));
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    configured: true,
    account: { id: "u1", name: "Player", email: null, avatarUrl: null },
    loading: false,
    signInWithGoogle: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
  }),
}));
vi.mock("./auth/client", () => {
  const from = (table: string) => {
    const read = async () => {
      if (table === "progress") await account.progressGate;
      if (table === "player_cards") await account.cardGate;
      const row = table === "progress" ? account.progress : table === "player_cards" ? account.card : null;
      return { data: row, error: null };
    };
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      order: () => query,
      limit: () => query,
      maybeSingle: read,
      upsert: async () => ({ error: null }),
      insert: async () => ({ error: null }),
      then: (done: (value: unknown) => unknown, failed?: (reason: unknown) => unknown) => read().then(({ data }) => ({ data: data ? [data] : [], error: null })).then(done, failed),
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

beforeEach(() => {
  store.clear();
  store.set("skill-tree:tutorial-seen", "1");
  store.set("skill-tree:show-all:u1", "1");
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  account.progress = { tree_id: football.id, done: [], player_level: football.playerLevels![0].id, player_step: 1, practice_days: [] };
  account.card = { player_position: "GK", preferred_foot: "left", position_at: null, foot_at: null };
  account.progressGate = new Promise<void>((resolve) => (account.releaseProgress = resolve));
  account.cardGate = new Promise<void>((resolve) => (account.releaseCard = resolve));
});
afterEach(cleanup);

const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 50))));
const chooser = () => within(document.querySelector<HTMLElement>(".chooser")!);
const openPart = () => {
  fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${football.shortName ?? football.title}`) }));
  fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${football.branches[0].name}`) }));
};
const openCard = () => {
  fireEvent.click(screen.getByRole("button", { name: t.tabs.progress }));
  for (const summary of document.querySelectorAll("summary")) if (summary.textContent?.includes(t.playerCard.title)) fireEvent.click(summary);
};
const picker = () => screen.queryByRole("dialog", { name: t.levelPicker.title });

describe("while the account is still loading", () => {
  it("does not ask for the level the account already has", async () => {
    render(<App />);
    openPart();
    await settle();
    expect(picker()).toBeNull();
    await act(async () => account.releaseProgress());
    await settle();
    expect(picker()).toBeNull();
  });

  it("still asks once the account turns out to have no level", async () => {
    account.progress = null;
    render(<App />);
    openPart();
    await act(async () => account.releaseProgress());
    await waitFor(() => expect(picker()).not.toBeNull());
  });

  it("does not offer to pick a level before the progress has arrived", async () => {
    render(<App />);
    openCard();
    await settle();
    expect(screen.queryByRole("button", { name: t.progressScreen.pickLevel })).toBeNull();
  });

  it("does not ask for position and foot before the card has arrived", async () => {
    render(<App />);
    await act(async () => account.releaseProgress());
    openCard();
    await settle();
    expect(screen.queryByRole("radiogroup", { name: t.playerCard.position })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: t.playerCard.foot })).toBeNull();
    expect(screen.queryByText(t.playerCard.unset)).toBeNull();
    await act(async () => account.releaseCard());
    await waitFor(() => expect(screen.getByRole("radio", { name: /Goalkeeper/ }).getAttribute("aria-checked")).toBe("true"));
  });

  it("does not pick the play of the day before the position has arrived", async () => {
    render(<App />);
    await act(async () => account.releaseProgress());
    await settle();
    expect(screen.queryAllByText(t.theory.title)).toHaveLength(0);
    await act(async () => account.releaseCard());
    await waitFor(() => expect(screen.queryAllByText(t.theory.title).length).toBeGreaterThan(0));
  });
});
