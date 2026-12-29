// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { loadPlayerLevel } from "./lib/progress";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};

const account = vi.hoisted(() => ({
  progress: null as Record<string, unknown> | null,
  card: null as Record<string, unknown> | null,
  releaseProgress: () => {},
  releaseCard: () => {},
  releaseSave: () => {},
  progressGate: Promise.resolve(),
  cardGate: Promise.resolve(),
  saveGate: Promise.resolve(),
  cardError: null as { message: string } | null,
  writes: [] as { table: string; row: Record<string, unknown> }[],
  progressSaveError: null as { message: string } | null,
  user: "u1" as string | null,
  loading: false,
  signOut: () => {},
}));
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    configured: true,
    account: account.user ? { id: account.user, name: "Player", email: null, avatarUrl: null } : null,
    loading: account.loading,
    signInWithGoogle: async () => null,
    signOut: async () => account.signOut(),
    deleteAccount: async () => null,
  }),
}));
vi.mock("./auth/client", () => {
  const from = (table: string) => {
    const read = async () => {
      if (table === "progress") await account.progressGate;
      if (table === "player_cards") await account.cardGate;
      const row = table === "progress" ? account.progress : table === "player_cards" ? account.card : null;
      return { data: row, error: table === "player_cards" ? account.cardError : null };
    };
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      order: () => query,
      limit: () => query,
      maybeSingle: read,
      upsert: async (row: Record<string, unknown>) => {
        account.writes.push({ table, row });
        if (table === "player_cards") await account.saveGate;
        return { error: table === "progress" ? account.progressSaveError : null };
      },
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
  account.saveGate = Promise.resolve();
  account.cardError = null;
  account.writes = [];
  account.progressSaveError = null;
  account.user = "u1";
  account.loading = false;
  account.signOut = () => {};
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

  it("does not show another account's full card while sign-in is being checked", async () => {
    store.set("skill-tree:card", JSON.stringify({ position: "ST", foot: "right", userId: "a" }));
    account.user = null;
    account.loading = true;
    store.set("skill-tree:show-all:guest", "1");
    render(<App />);
    openCard();
    await settle();
    expect(screen.queryByRole("radiogroup", { name: t.playerCard.position })).toBeNull();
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

  it("does not pick the play of the day before the account's progress has arrived", async () => {
    render(<App />);
    await settle();
    expect(screen.queryAllByText(t.theory.title)).toHaveLength(0);
    await act(async () => account.releaseProgress());
    await waitFor(() => expect(screen.queryAllByText(t.theory.title).length).toBeGreaterThan(0));
  });
});

const level = football.playerLevels![1].id;
const levelWrites = () => account.writes.filter((w) => w.table === "progress").map((w) => w.row.player_level);
const synced = (userId: string) => {
  for (const kind of ["account", "lifts", "results"]) store.set(`skill-tree:${football.id}:synced-${kind}`, userId);
};
const loadAccount = async () => {
  render(<App />);
  await act(async () => {
    account.releaseProgress();
    account.releaseCard();
  });
  await settle();
};

describe("the level of an account that has none", () => {
  beforeEach(() => store.set(`skill-tree:${football.id}:player-level`, level));

  it("does not take over the previous account's level", async () => {
    synced("other");
    account.progress = null;
    await loadAccount();
    expect(loadPlayerLevel(football)).toBeNull();
    expect(levelWrites().filter((l) => l !== null)).toEqual([]);
  });

  it("forgets a level that was reset on another device", async () => {
    synced("u1");
    account.progress = { tree_id: football.id, done: [], player_level: null, player_step: 1, practice_days: [] };
    await loadAccount();
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 900))));
    expect(loadPlayerLevel(football)).toBeNull();
    expect(levelWrites().filter((l) => l !== null)).toEqual([]);
  });

  it("keeps a guest's level on the first sign-in to a new account", async () => {
    account.progress = null;
    await loadAccount();
    expect(loadPlayerLevel(football)).toBe(level);
    expect(levelWrites()).toContain(level);
  });
});

describe("a level picked while its upload fails", () => {
  const other = football.playerLevels![0].id;
  const row = (playerLevel: string | null) => ({ tree_id: football.id, done: [], player_level: playerLevel, player_step: 1, practice_days: [] });
  const debounce = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 900))));
  const pick = async (id: string) => {
    fireEvent.click(screen.getAllByRole("button", { name: new RegExp(`^${t.header.level(null).split(":")[0]}`) })[0]);
    const name = football.playerLevels!.find((l) => l.id === id)!.name;
    fireEvent.click(within(picker()!).getAllByRole("button", { name: new RegExp(name) })[0]);
    await settle();
  };

  it.each([
    ["the account has no level", null, other],
    ["the account still has the old level", level, other],
  ])("survives a reload and is uploaded again when %s", async (_, accountLevel, picked) => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    synced("u1");
    account.progress = row(accountLevel);
    await loadAccount();
    openPart();
    await settle();
    account.progressSaveError = { message: "offline" };
    if (picker()) fireEvent.keyDown(picker()!, { key: "Escape" });
    await pick(picked!);
    await debounce();
    expect(loadPlayerLevel(football)).toBe(picked);

    // Reload while the upload still fails: nothing may be taken away.
    cleanup();
    window.history.replaceState(null, "", "/");
    await loadAccount();
    expect(loadPlayerLevel(football)).toBe(picked);

    cleanup();
    window.history.replaceState(null, "", "/");
    account.progressSaveError = null;
    account.writes = [];
    await loadAccount();
    await debounce();
    expect(loadPlayerLevel(football)).toBe(picked);
    expect(levelWrites().at(-1)).toBe(picked);
  });
});

describe("a second account on a shared device", () => {
  const DAY = "2026-01-05";
  const days = `skill-tree:${football.id}:practice-days`;
  const redirectIn = async () => {
    account.user = null;
    account.loading = true;
    const view = render(<App />);
    account.user = "b";
    account.loading = false;
    view.rerender(<App />);
    await act(async () => {
      account.releaseProgress();
      account.releaseCard();
    });
    await settle();
  };
  beforeEach(() => {
    synced("a");
    store.set(days, JSON.stringify([DAY]));
  });

  it("opens the tabs for a returning player whose activity the first player also had", async () => {
    store.set("skill-tree:stage-high:guest", "0");
    account.progress = { tree_id: football.id, done: [], player_level: null, player_step: 1, practice_days: [DAY] };
    await redirectIn();
    expect(store.get("skill-tree:stage-high:b")).toBe("4");
  });

  it("does not give a new player the first player's guest tabs", async () => {
    store.set("skill-tree:stage-high:guest", "4");
    account.progress = null;
    await redirectIn();
    expect(store.get("skill-tree:stage-high:b")).toBe("0");
  });

  it.each(["at once", "after a failed first sync"])("does not give a new player the first player's guest Show all, %s", async (when) => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    store.set("skill-tree:show-all:guest", "1");
    store.delete("skill-tree:show-all:b");
    account.progress = null;
    if (when !== "at once") account.progressSaveError = { message: "offline" };
    await redirectIn();
    if (when !== "at once") {
      account.progressSaveError = null;
      await act(async () => void window.dispatchEvent(new Event("online")));
      await settle();
    }
    expect(store.get("skill-tree:show-all:b")).toBeUndefined();
    expect(store.get("skill-tree:stage-high:b")).toBe("0");
  });

  it("does not save the first account's tabs for the second on a direct switch", async () => {
    synced("a");
    account.user = "a";
    account.progress = { tree_id: football.id, done: football.skills.slice(0, 12).map((s) => s.id), player_level: null, player_step: 1, practice_days: [] };
    const view = render(<App />);
    await act(async () => {
      account.releaseProgress();
      account.releaseCard();
    });
    await settle();
    expect(store.get("skill-tree:stage-high:a")).toBe("4");
    account.progress = null;
    account.user = "b";
    view.rerender(<App />);
    await settle();
    expect(store.get("skill-tree:stage-high:b")).toBe("0");
  });

  it("does not give a new player tabs for the first player's activity, without a reload", async () => {
    account.progress = null;
    account.user = null;
    const view = render(<App />);
    await settle();
    account.user = "b";
    view.rerender(<App />);
    await act(async () => {
      account.releaseProgress();
      account.releaseCard();
    });
    await settle();
    expect(store.get("skill-tree:stage-high:b")).toBe("0");
  });
});

describe("level and card prompts", () => {
  it("offers no level anywhere while the account is loading", async () => {
    render(<App />);
    await settle();
    expect(screen.queryByRole("button", { name: t.header.level(null) })).toBeNull();
    await act(async () => account.releaseProgress());
    await waitFor(() => expect(screen.queryByRole("button", { name: new RegExp(`^${t.header.level(football.playerLevels![0].name)}`) })).not.toBeNull());
  });

  it("shows no empty card pickers when the card could not be loaded", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    account.cardError = { message: "offline" };
    await loadAccount();
    openCard();
    await settle();
    expect(screen.queryByRole("radiogroup", { name: t.playerCard.position })).toBeNull();
    expect(screen.queryByText(t.playerCard.unset)).toBeNull();
  });
});

describe("signing out", () => {
  it("waits for a card save that is still on its way", async () => {
    const signOut = vi.fn();
    account.signOut = signOut;
    await loadAccount();
    openCard();
    await settle();
    account.saveGate = new Promise<void>((resolve) => (account.releaseSave = resolve));
    fireEvent.click(screen.getByRole("radio", { name: /Striker/ }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${t.tabs.menu}`) }));
    fireEvent.click(document.querySelector<HTMLElement>('.menu-item[data-tab="settings"]')!);
    fireEvent.click(screen.getByRole("button", { name: t.account.signOut }));
    await settle();
    expect(signOut).not.toHaveBeenCalled();
    await act(async () => account.releaseSave());
    await waitFor(() => expect(signOut).toHaveBeenCalled());
  });
});

describe("a kept test run and an account change without a reload", () => {
  const skill = football.skills.find((s) => s.requires.length === 0 && (s.check?.kind === "count" || s.check?.kind === "hits") && s.check.seconds === undefined)!;
  const branch = football.branches.find((b) => b.id === skill.branch) ?? football.branches[0];
  const wait = () => new Promise((resolve) => setTimeout(resolve, 50));
  const openSkill = () => {
    if (!document.querySelector(`[data-skill-id="${skill.id}"]:not(.chooser-continue)`)) {
      fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${football.shortName ?? football.title}`) }));
      fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${branch.name}`) }));
    }
    fireEvent.click(document.querySelector<HTMLElement>(`[data-skill-id="${skill.id}"]:not(.chooser-continue)`)!);
  };
  const openTest = async () => fireEvent.click((await screen.findAllByRole("button", { name: t.testMode.open, hidden: true }))[0]);
  const count = () => document.querySelector(".test-number")!.textContent;
  const countTwice = async () => {
    openSkill();
    await openTest();
    const start = screen.queryByRole("button", { name: t.testMode.start });
    if (start) fireEvent.click(start);
    const name = skill.check!.kind === "hits" ? t.testMode.hit : t.testMode.addLabel;
    fireEvent.click(screen.getByRole("button", { name }));
    fireEvent.click(screen.getByRole("button", { name }));
    expect(count()).toBe("2");
  };
  const signInAs = async (user: string, view: ReturnType<typeof render>) => {
    account.user = user;
    view.rerender(<App />);
    await settle();
  };
  const start = async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    store.set("skill-tree:show-all:b", "1");
    const view = render(<App />);
    await act(async () => {
      account.releaseProgress();
      account.releaseCard();
    });
    await settle();
    return view;
  };

  it("does not show one account's count to the next", async () => {
    const view = await start();
    await countTwice();
    await act(async () => {
      window.history.back();
      await wait();
    });
    expect(document.querySelector(".test-mode")).toBeNull();
    await signInAs("b", view);
    openSkill();
    await openTest();
    expect(count()).toBe("0");
  });

  it("closes an open test, so its count cannot be saved by the next account", async () => {
    const view = await start();
    await countTwice();
    await signInAs("b", view);
    expect(document.querySelector(".test-mode")).toBeNull();
    openSkill();
    await openTest();
    expect(count()).toBe("0");
  });
});
