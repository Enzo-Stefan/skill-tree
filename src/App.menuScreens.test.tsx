// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { saveProgress } from "./lib/progress";
import { saveScreenTipSeen, screenTipSeen, TIP_SCREENS, TUTORIAL_KEY } from "./lib/tutorial";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({ configured: false, account: null, loading: false, signInWithGoogle: async () => null, signOut: async () => {}, deleteAccount: async () => null }),
}));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  localStorage.setItem(TUTORIAL_KEY, "1");
  localStorage.setItem("skill-tree:show-all:guest", "1");
  saveProgress(football.id, new Set([football.skills[0].id]));
  TIP_SCREENS.forEach(saveScreenTipSeen);
});
afterEach(cleanup);

const tabButton = (tab: string) => document.querySelector<HTMLElement>(`.tabbar [data-tab="${tab}"]`)!;
const menuItems = () => [...document.querySelectorAll<HTMLElement>(".menu-item")].map((b) => b.dataset.tab);
const heading = (name: string) => screen.getByRole("heading", { level: 1, name });
const back = () => screen.queryByRole("button", { name: t.tabs.backToMenu });
function open(to: string) {
  fireEvent.click(tabButton("menu"));
  fireEvent.click(document.querySelector<HTMLElement>(`.menu-item[data-tab="${to}"]`)!);
}
const screens = [
  ["stats", t.tabs.stats],
  ["plan", t.tabs.plan],
  ["career", t.career.career],
  ["leaderboard", t.leaderboard.title],
  ["settings", t.tabs.settings],
] as const;

describe("screens opened from Menu", () => {
  it("lists My stats first, then My plan and the rest", () => {
    render(<App />);
    fireEvent.click(tabButton("menu"));
    expect(menuItems()).toEqual(["stats", "plan", "career", "leaderboard", "settings"]);
  });

  it("shows the player's stats on My stats, and keeps the Progress tab", () => {
    render(<App />);
    open("stats");
    expect(heading(t.tabs.stats)).toBeTruthy();
    expect(screen.getByRole("heading", { name: t.xp.form })).toBeTruthy();
    expect(tabButton("menu").getAttribute("aria-current")).toBe("page");
    fireEvent.click(tabButton("progress"));
    expect(heading(t.tabs.progress)).toBeTruthy();
    expect(back()).toBeNull();
  });

  it.each(screens)("goes back from %s to Menu with the arrow", async (to, name) => {
    render(<App />);
    open(to);
    expect(heading(name)).toBeTruthy();
    fireEvent.click(back()!);
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
    expect(window.history.state?.menuScreen ?? null).toBeNull();
    expect((document.activeElement as HTMLElement).dataset.tab).toBe(to);
  });

  // Changing the language reloads the page, and the history entry keeps what it said before.
  it("goes back to Menu after a reload on a Menu screen", async () => {
    window.history.replaceState({ menuScreen: "settings" }, "");
    render(<App />);
    open("stats");
    fireEvent.click(back()!);
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
  });

  // Leaving by the tab bar and then pressing Forward leaves an older Menu entry under the next one.
  it("goes back to Menu when the entry below names another Menu screen", async () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
    render(<App />);
    open("settings");
    fireEvent.click(tabButton("train"));
    await settle();
    window.history.forward();
    await settle();
    open("career");
    fireEvent.click(back()!);
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
  });

  it("goes back from My stats with the browser's Back, and Forward reopens it", async () => {
    render(<App />);
    open("stats");
    window.history.back();
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
    window.history.forward();
    await waitFor(() => expect(heading(t.tabs.stats)).toBeTruthy());
  });

  it.each(screens)("goes back from %s to Menu with the arrow", async (to, name) => {
    render(<App />);
    open(to);
    expect(heading(name)).toBeTruthy();
    fireEvent.click(back()!);
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
    expect(window.history.state?.menuScreen ?? null).toBeNull();
    expect((document.activeElement as HTMLElement).dataset.tab).toBe(to);
  });

  // Changing the language reloads the page, and the history entry keeps what it said before.
  it("goes back to Menu after a reload on a Menu screen", async () => {
    window.history.replaceState({ menuScreen: "settings" }, "");
    render(<App />);
    open("stats");
    fireEvent.click(back()!);
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
  });

  it("goes back from My stats with the browser's Back, and Forward reopens it", async () => {
    render(<App />);
    open("stats");
    window.history.back();
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
    window.history.forward();
    await waitFor(() => expect(heading(t.tabs.stats)).toBeTruthy());
  });

  it.each([["settings", "settings"], ["career", "career"]] as const)("goes back with the arrow after Back, Forward onto an older %s entry, then %s", async (first, second) => {
    const popped = (go: () => void) => {
      const pop = new Promise<void>((resolve) => window.addEventListener("popstate", () => resolve(), { once: true }));
      go();
      return pop;
    };
    render(<App />);
    open(first);
    await popped(() => fireEvent.click(tabButton("train")));
    await popped(() => window.history.forward());
    open(second);
    expect(back()).not.toBeNull();
    fireEvent.click(back()!);
    await waitFor(() => expect(heading(t.tabs.menu)).toBeTruthy());
  });

  it("still reaches Menu when the screen has no history step of its own", () => {
    render(<App />);
    open("plan");
    window.history.replaceState({ ...window.history.state, menuScreen: null }, "");
    fireEvent.click(back()!);
    expect(heading(t.tabs.menu)).toBeTruthy();
  });

  it("has no My stats until Progress is unlocked", () => {
    localStorage.clear();
    localStorage.setItem(TUTORIAL_KEY, "1");
    TIP_SCREENS.forEach(saveScreenTipSeen);
    render(<App />);
    fireEvent.click(tabButton("menu"));
    expect(menuItems()).not.toContain("stats");
  });

  it("shares one tip between My stats and Progress", () => {
    localStorage.removeItem("skill-tree:tip-seen:progress");
    render(<App />);
    open("stats");
    const card = screen.getByRole("dialog");
    expect(within(card).getByRole("heading").textContent).toBe(t.screenTips.progress.points.title);
    fireEvent.click(within(card).getByRole("button", { name: t.tour.close }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screenTipSeen("progress")).toBe(true);
    fireEvent.click(tabButton("progress"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("closing a tutorial", () => {
  it("has a close button on every step, including the last", () => {
    localStorage.removeItem(TUTORIAL_KEY);
    localStorage.removeItem(`skill-tree:${football.id}`);
    render(<App />);
    for (let i = 0; i < 10 && screen.queryByRole("button", { name: t.tour.next }); i++) {
      expect(screen.getByRole("button", { name: t.tour.close })).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: t.tour.next }));
    }
    fireEvent.click(screen.getByRole("button", { name: t.tour.close }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
