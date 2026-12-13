// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { weights } from "./data/weights";
import { loadPlayerLevel, saveProgress } from "./lib/progress";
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
    expect(next.textContent).toBe(t.chooser.continue(football.skills.find((s) => s.id === id)!.name));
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

  it("opens More at its top after a part was visited on a phone", async () => {
    phone = true;
    render(<App />);
    openArea();
    openPart();
    fireEvent.click(screen.getByRole("button", { name: t.app.skipForNow }));
    await goBack(() => window.history.back());
    await goBack(() => window.history.back());
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const more = document.querySelector<HTMLDetailsElement>(".train-more > details")!;
    fireEvent.click(more.querySelector("summary")!);
    await waitFor(() => expect(more.querySelector(".tree")).not.toBeNull());
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(scroll).not.toHaveBeenCalled();
  });

  it("keeps the old Train content and the whole tree under More", async () => {
    render(<App />);
    const more = document.querySelector<HTMLDetailsElement>(".train-more > details")!;
    fireEvent.click(more.querySelector("summary")!);
    await waitFor(() => expect(more.querySelector(".tree")).not.toBeNull());
    expect(more.querySelector(".area-pill")).not.toBeNull();
    expect(more.querySelector(".dash")).not.toBeNull();
  });
});
