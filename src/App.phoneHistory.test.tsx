// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { t } from "./i18n";
import { trees } from "./data";
import App from "./App";

vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
window.scrollTo = () => {};
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

// The full suite can leave a broken localStorage behind; give this file its own in-memory one.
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

const tree = trees[0];
const first = tree.skills[0];
const chooser = () => within(document.querySelector<HTMLElement>(".chooser")!);

beforeEach(() => {
  store.clear();
  store.set("skill-tree:tutorial-seen", "1");
  store.set("skill-tree:active-tree", tree.id);
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("skill page history on a phone", () => {
  it("opens the full page from the skill sheet and stays on it", async () => {
    render(<App />);
    fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${tree.shortName ?? tree.title}`) }));
    fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${tree.branches[0].name}`) }));
    fireEvent.click(document.querySelector<HTMLElement>(`[data-skill-id="${first.id}"]:not(.chooser-continue)`)!);
    fireEvent.click(await screen.findByRole("button", { name: t.panel.openPage, hidden: true }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(window.location.search).toContain(`skill=${first.id}`);
    expect(document.querySelector(".skill-page")).not.toBeNull();
    expect(window.history.state?.skillSheet).toBeUndefined();
  });

  it("closes the page back to the tree with one Back press, with no sheet left behind", async () => {
    render(<App />);
    fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${tree.shortName ?? tree.title}`) }));
    fireEvent.click(chooser().getByRole("button", { name: new RegExp(`^${tree.branches[0].name}`) }));
    fireEvent.click(document.querySelector<HTMLElement>(`[data-skill-id="${first.id}"]:not(.chooser-continue)`)!);
    fireEvent.click(await screen.findByRole("button", { name: t.panel.openPage, hidden: true }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    const pop = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
    fireEvent.click(screen.getByRole("button", { name: t.skillPage.back }));
    await pop;
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.querySelector(".skill-page")).toBeNull();
    expect(window.location.search).not.toContain("skill=");
    expect(document.querySelector(".panel.sheet")).toBeNull();
  });
});
