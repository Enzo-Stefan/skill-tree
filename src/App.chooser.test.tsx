// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { weights } from "./data/weights";
import { addOwn, liveOwn, loadOwn, saveOwn } from "./lib/ownAchievements";
import { loadLevelAsked, loadPlayerLevel, savePlayerLevel, saveProgress } from "./lib/progress";
import { dayKey, savePracticeDays, saveStreakState, weekOf } from "./lib/streak";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};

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
  // A returning visitor: the first-visit tutorial has its own tests.
  store.set("skill-tree:tutorial-seen", "1");
  phone = false;
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 700px"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
});
afterEach(cleanup);

const start = football.skills.find((s) => s.branch === null && s.requires.length === 0)!;
const branch = football.branches[0];
const inBranch = football.skills.filter((s) => s.branch === branch.id);

const chooser = () => within(document.querySelector<HTMLElement>(".chooser")!);
const starts = (name: string) => new RegExp(`^${name}`);
const heading = () => chooser().getByRole("heading", { level: 2 }).textContent;
const listed = () => [...document.querySelectorAll(".chooser [data-skill-id]")].map((b) => b.getAttribute("data-skill-id"));
const openArea = () => fireEvent.click(chooser().getByRole("button", { name: starts(football.shortName ?? football.title) }));
const openPart = () => fireEvent.click(chooser().getByRole("button", { name: starts(branch.name) }));
const sectionsShown = () => {
  const ids = listed().map((id) => football.skills.find((s) => s.id === id)!.branch);
  return [...new Set(ids.filter((b) => b !== null))];
};
const picker = () => screen.queryByRole("dialog", { name: t.levelPicker.title });

async function goBack(how: () => void) {
  await act(async () => {
    const pop = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    how();
    await pop;
  });
}

describe("Train chooser", () => {
  it("shows the areas first, with no level popup, no Continue, and More closed", () => {
    render(<App />);
    expect(heading()).toBe(t.chooser.areaTitle);
    expect(document.querySelectorAll(".chooser-card")).toHaveLength(2);
    expect(picker()).toBeNull();
    expect(document.querySelector(".chooser-continue")).toBeNull();
    expect(document.querySelector<HTMLDetailsElement>(".train-more > details")!.open).toBe(false);
    expect(document.querySelector(".tree")).toBeNull();
  });

  it("shows Play of the day on the first step without opening More, and not inside a part list", () => {
    render(<App />);
    const play = () => screen.queryByText(t.theory.title, { selector: ".more-title" });
    expect(play()!.closest(".train-more")).toBeNull();
    openArea();
    expect(play()).toBeNull();
  });

  it("goes area, part, skills; asks the level once; shows locked skills only behind See all", async () => {
    render(<App />);
    openArea();
    expect(heading()).toBe(t.chooser.partTitle);
    expect(chooser().getAllByText(t.tree.branchCount(0, inBranch.length)).length).toBeGreaterThan(0);
    expect(picker()).toBeNull();
    openPart();
    expect(heading()).toBe(branch.name);
    expect(listed()).toEqual([start.id]);
    fireEvent.click(screen.getByRole("button", { name: t.app.skipForNow }));
    expect(picker()).toBeNull();
    expect(loadPlayerLevel(football)).toBeNull();

    fireEvent.click(chooser().getByRole("button", { name: t.chooser.seeAll }));
    expect(listed()).toHaveLength(inBranch.length + 1);
    fireEvent.click(chooser().getByRole("button", { name: t.chooser.showFewer }));
    expect(listed()).toEqual([start.id]);

    await goBack(() => fireEvent.click(chooser().getByRole("button", { name: t.chooser.backToParts })));
    expect(heading()).toBe(t.chooser.partTitle);
    openPart();
    expect(picker()).toBeNull();
    expect(listed()).toEqual([start.id]);

    // Browser Back walks the steps.
    await goBack(() => window.history.back());
    expect(heading()).toBe(t.chooser.partTitle);
    await goBack(() => window.history.back());
    expect(heading()).toBe(t.chooser.areaTitle);
  });

  it("has no See all in a part with nothing locked", () => {
    saveProgress(football.id, new Set([start, ...inBranch].map((s) => s.id)));
    render(<App />);
    openArea();
    openPart();
    expect(listed()).toHaveLength(inBranch.length);
    expect(chooser().queryByRole("button", { name: t.chooser.seeAll })).toBeNull();
  });

  function openAreasScreen() {
    fireEvent.click(document.querySelector(".train-more summary")!);
    fireEvent.click(document.querySelector(".area-row .area-pill")!);
  }

  it("shows one album section on Areas and every chip, ends and parts, switches it in place", () => {
    render(<App />);
    openAreasScreen();
    const group = screen.getByRole("group", { name: t.branchTabs.label });
    const chips = within(group).getAllByRole("button");
    expect(chips).toHaveLength(football.branches.length + 1);
    expect(chips.some((c) => c.textContent?.startsWith("All"))).toBe(false);
    const pages = () => [...document.querySelectorAll(".album-page")].map((p) => p.querySelector(".album-head span")!.textContent);
    expect(pages()).toHaveLength(1);
    fireEvent.click(within(group).getByRole("button", { name: starts(t.areas.albumEnds) }));
    expect(pages()).toEqual([t.areas.albumEnds]);
    fireEvent.click(within(group).getByRole("button", { name: starts(football.branches[1].name) }));
    expect(screen.getByRole("heading", { level: 1, name: t.areas.title })).not.toBeNull();
    expect(pages()).toHaveLength(1);
    expect(pages()).not.toEqual([t.areas.albumEnds]);
  });

  it("reopens Areas on the last end chip tapped after leaving the screen", () => {
    render(<App />);
    openAreasScreen();
    const pages = () => [...document.querySelectorAll(".album-page")].map((p) => p.querySelector(".album-head span")!.textContent);
    fireEvent.click(within(screen.getByRole("group", { name: t.branchTabs.label })).getByRole("button", { name: starts(t.areas.albumEnds) }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.train }));
    openAreasScreen();
    expect(pages()).toEqual([t.areas.albumEnds]);
  });

  it("never shows more than one section at a time, on any step or under More", () => {
    render(<App />);
    fireEvent.click(document.querySelector(".train-more > details > summary")!);
    expect(sectionsShown()).toEqual([]);
    expect(document.querySelector(".tree, .tree-wrap")).toBeNull();
    openArea();
    expect(sectionsShown()).toEqual([]);
    openPart();
    fireEvent.click(screen.getByRole("button", { name: t.app.skipForNow }));
    expect(sectionsShown()).toEqual([]);
    fireEvent.click(chooser().getByRole("button", { name: t.chooser.seeAll }));
    expect(sectionsShown()).toEqual([branch.id]);
    expect(document.querySelector(".tree, .tree-wrap")).toBeNull();
  });

  it("does not ask again after a reload once skipped", () => {
    const first = render(<App />);
    openArea();
    openPart();
    fireEvent.click(screen.getByRole("button", { name: t.app.skipForNow }));
    first.unmount();
    render(<App />);
    // The step is kept in the history entry, so a reload lands on it.
    expect(heading()).toBe(branch.name);
    expect(picker()).toBeNull();
  });

  it("counts Back on the level question as answered", async () => {
    render(<App />);
    openArea();
    openPart();
    expect(picker()).not.toBeNull();
    await goBack(() => window.history.back());
    expect(picker()).toBeNull();
    expect(loadLevelAsked(football.id)).toBe(true);
    openPart();
    expect(picker()).toBeNull();
  });

  it("removes the player's own achievements on Reset", () => {
    saveOwn(football.id, { owner: null, items: addOwn([], "School cup", "Won it", "entry-0001", "2026-12-01T10:00:00.000Z") });
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
    fireEvent.click(screen.getByRole("button", { name: starts(t.settings.reset) }));
    fireEvent.click(screen.getByRole("button", { name: starts(t.header.resetConfirm) }));
    expect(liveOwn(loadOwn(football.id).items)).toEqual([]);
  });

  it("asks the level again after Reset", () => {
    render(<App />);
    openArea();
    openPart();
    fireEvent.click(screen.getByRole("button", { name: t.app.skipForNow }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
    fireEvent.click(screen.getByRole("button", { name: starts(t.settings.reset) }));
    fireEvent.click(screen.getByRole("button", { name: starts(t.header.resetConfirm) }));
    expect(loadLevelAsked(football.id)).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: t.tabs.train }));
    openArea();
    openPart();
    expect(picker()).not.toBeNull();
  });

  it("disables the areas while switching, and Back returns to them", async () => {
    render(<App />);
    fireEvent.click(chooser().getByRole("button", { name: starts(weights.shortName ?? weights.title) }));
    const cards = [...document.querySelectorAll<HTMLButtonElement>(".chooser-card")];
    expect(cards.every((c) => c.getAttribute("aria-disabled") === "true")).toBe(true);
    // Still focusable, so keyboard focus is not dropped while switching.
    expect(cards.some((c) => c.disabled)).toBe(false);
    expect(cards.filter((c) => c.getAttribute("aria-busy") === "true")).toHaveLength(1);
    expect(window.history.state.train).toMatchObject({ tree: weights.id, branch: null });
    await waitFor(() => expect(store.get("skill-tree:active-tree")).toBe(weights.id));
    await goBack(() => window.history.back());
    expect(heading()).toBe(t.chooser.areaTitle);
    expect([...document.querySelectorAll<HTMLButtonElement>(".chooser-card")].some((c) => c.getAttribute("aria-disabled") === "true")).toBe(false);
  });

  it("goes Back to the areas after the reload that switching area does", async () => {
    // The entries left by picking Strength from Football: the area step, then the pushed Strength step.
    store.set("skill-tree:active-tree", weights.id);
    window.history.pushState({ train: { tree: weights.id, branch: null, pushed: true } }, "");
    render(<App />);
    expect(heading()).toBe(t.chooser.partTitle);
    await goBack(() => window.history.back());
    expect(heading()).toBe(t.chooser.areaTitle);
    expect([...document.querySelectorAll<HTMLButtonElement>(".chooser-card")].some((c) => c.getAttribute("aria-disabled") === "true")).toBe(false);
  });

  it("closes More when a part is opened, so Back finds it closed", async () => {
    render(<App />);
    const more = () => document.querySelector<HTMLDetailsElement>(".train-more > details")!;
    fireEvent.click(more().querySelector("summary")!);
    await waitFor(() => expect(more().open).toBe(true));
    openArea();
    openPart();
    await goBack(() => window.history.back());
    await goBack(() => window.history.back());
    expect(heading()).toBe(t.chooser.areaTitle);
    expect(more().open).toBe(false);
    expect(more().querySelector(".tree")).toBeNull();
  });

  it("goes back to the earlier area when Back lands on one of its steps after switching area", async () => {
    // Football part, then Strength picked from inside it: the old entry belongs to Football, the app is on Strength.
    window.history.replaceState({ train: { tree: football.id, branch: branch.id, pushed: true } }, "");
    store.set("skill-tree:active-tree", weights.id);
    window.history.pushState({ train: { tree: weights.id, branch: null, pushed: true } }, "");
    render(<App />);
    await goBack(() => window.history.back());
    await waitFor(() => expect(store.get("skill-tree:active-tree")).toBe(football.id));
  });

  it("shows the level-up banner on Home only", () => {
    // Pinned to a Wednesday: the practice days below must group into whole weeks.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 9, 12));
    savePlayerLevel(football.id, football.playerLevels![0].id);
    const past = [7, 14, 21, 28, 35, 42, 49, 56].flatMap((ago) =>
      [0, 1, 2].map((n) => dayKey(new Date(Date.now() - (ago + n) * 86_400_000))),
    );
    savePracticeDays(football.id, past);
    saveStreakState(football.id, { since: weekOf([...past].sort()[0]), askedWeek: null });
    render(<App />);
    expect(document.querySelector(".levelup")).not.toBeNull();
    openArea();
    expect(document.querySelector(".levelup")).toBeNull();
    vi.useRealTimers();
  });

  it("opens the skill panel from a skill, and Back on a phone closes it before leaving the part", async () => {
    phone = true;
    render(<App />);
    openArea();
    openPart();
    expect(document.querySelector(".panel")).toBeNull();
    fireEvent.click(document.querySelector<HTMLElement>(`.chooser [data-skill-id="${start.id}"]`)!);
    expect(document.querySelector(".panel.sheet h2")?.textContent).toBe(start.name);
    await goBack(() => window.history.back());
    await waitFor(() => expect(document.querySelector(".panel")).toBeNull());
    expect(heading()).toBe(branch.name);
  });

  it("offers a returning player one Continue button that opens the next skill", () => {
    saveProgress(football.id, new Set([start.id]));
    render(<App />);
    const next = document.querySelector<HTMLButtonElement>(".chooser-continue")!;
    fireEvent.click(next);
    const id = next.getAttribute("data-skill-id")!;
    expect(next.textContent).toBe(t.hero.start);
    expect(document.getElementById(next.getAttribute("aria-describedby")!)!.textContent).toBe(`${t.tree.nextUp} ${football.skills.find((s) => s.id === id)!.name}`);
    expect(document.querySelector(".panel h2")?.textContent).toBe(football.skills.find((s) => s.id === id)!.name);
    expect(picker()).toBeNull();
  });

  it("lands on the skill's part after closing a skill link", () => {
    window.history.replaceState(null, "", `/?skill=${inBranch[0].id}`);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: t.skillPage.back }));
    expect(heading()).toBe(branch.name);
  });

  it("lands on the Strength parts after the reload that switching area does, with no level question", () => {
    store.set("skill-tree:active-tree", weights.id);
    window.history.replaceState({ train: { tree: weights.id, branch: null, pushed: true } }, "");
    render(<App />);
    expect(heading()).toBe(t.chooser.partTitle);
    expect(document.querySelectorAll(".chooser-card")).toHaveLength(weights.branches.length);
    fireEvent.click(chooser().getByRole("button", { name: starts(weights.branches[0].name) }));
    expect(heading()).toBe(weights.branches[0].name);
    expect(picker()).toBeNull();
  });

  it("keeps the old Train content under More, without the whole tree", () => {
    render(<App />);
    const more = document.querySelector<HTMLDetailsElement>(".train-more > details")!;
    fireEvent.click(more.querySelector("summary")!);
    expect(more.querySelector(".area-pill")).not.toBeNull();
    expect(more.querySelector(".dash")).not.toBeNull();
    expect(more.querySelector(".tree, .tree-wrap")).toBeNull();
  });
});
