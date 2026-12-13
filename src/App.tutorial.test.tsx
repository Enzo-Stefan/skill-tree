// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { saveProgress } from "./lib/progress";
import { TUTORIAL_KEY } from "./lib/tutorial";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};

// Accounts off unless a test turns them on to get the welcome dialog.
const accounts = vi.hoisted(() => ({ configured: false }));
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({ configured: accounts.configured, account: null, loading: false, signInWithGoogle: async () => null, signOut: async () => {}, deleteAccount: async () => null }),
}));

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
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 700px"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
});
afterEach(cleanup);

const tour = () => document.querySelector<HTMLElement>(".tour-card");
const title = () => tour()!.querySelector("h2")!.textContent;
function press(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
  // Focus stays in the card while it is open, whatever the screen behind does.
  if (tour()) expect(tour()!.contains(document.activeElement)).toBe(true);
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
    expect(title()).toBe(steps.tabs.title);
    expect(document.querySelectorAll('.tabbar [data-tab="progress"], .tabbar [data-tab="settings"]')).toHaveLength(2);
    press(t.tour.done);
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
    press(t.tour.skip);
    expect(tour()).toBeNull();
    expect(document.querySelector(".chooser-title")!.textContent).toBe(t.chooser.areaTitle);
  });

  it("is not shown to a player with saved progress, but replays from Settings", () => {
    saveProgress(football.id, new Set([football.skills[0].id]));
    render(<App />);
    expect(tour()).toBeNull();
    press(t.tabs.settings);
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

  it("stays off a shared skill link", () => {
    window.history.replaceState(null, "", `/?skill=${football.skills[0].id}&tree=${football.id}`);
    render(<App />);
    expect(tour()).toBeNull();
    expect(store.has(TUTORIAL_KEY)).toBe(false);
  });
});
