// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "./i18n";
import { football } from "./data/football";
import { saveProgress } from "./lib/progress";
import { screenTipSeen, TIP_SCREENS, TUTORIAL_KEY } from "./lib/tutorial";
import { SCREEN_TOURS } from "./components/tour";
import App from "./App";

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
window.scrollTo = () => {};
vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({ configured: false, account: null, loading: false, signInWithGoogle: async () => null, signOut: async () => {}, deleteAccount: async () => null }),
}));

let phone = false;
beforeEach(() => {
  localStorage.clear();
  phone = false;
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width: 700px"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  // A player who has done the first tour and unlocked every screen.
  localStorage.setItem(TUTORIAL_KEY, "1");
  localStorage.setItem("skill-tree:show-all:guest", "1");
  saveProgress(football.id, new Set([football.skills[0].id]));
});
afterEach(cleanup);

type Screen = (typeof TIP_SCREENS)[number];
const card = () => document.querySelector<HTMLElement>(".tour-card");
const title = () => card()?.querySelector("h2")?.textContent;
const tabButton = (tab: string) => document.querySelector<HTMLElement>(`.tabbar [data-tab="${tab}"]`)!;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
function open(to: Screen) {
  if (to === "progress") fireEvent.click(tabButton("progress"));
  else if (to === "areas") fireEvent.click(document.querySelector<HTMLElement>(".area-pill")!);
  else {
    fireEvent.click(tabButton("menu"));
    fireEvent.click(document.querySelector<HTMLElement>(`.menu-item[data-tab="${to}"]`)!);
  }
}
/** Goes to the end of the open tip and returns the titles it showed. */
function readAll(): string[] {
  const seen: string[] = [];
  for (let i = 0; i < 4 && card(); i++) {
    seen.push(title()!);
    fireEvent.click(card()!.querySelector<HTMLButtonElement>(".btn.primary")!);
  }
  expect(card()).toBeNull();
  return seen;
}
const textOf = (to: Screen) => Object.values(t.screenTips[to]).map((step) => step.title);

describe("screen tips", () => {
  it.each(TIP_SCREENS)("shows the %s tip on the first visit only", (to) => {
    render(<App />);
    expect(card()).toBeNull();
    open(to);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    const shown = readAll();
    expect(shown.length).toBeGreaterThanOrEqual(1);
    expect(shown.length).toBeLessThanOrEqual(3);
    expect(textOf(to)).toEqual(expect.arrayContaining(shown));
    fireEvent.click(tabButton("train"));
    open(to);
    expect(card()).toBeNull();
    cleanup();
    window.history.replaceState(null, "", "/");
    render(<App />);
    open(to);
    expect(card()).toBeNull();
  });

  it("has between one and three steps for every screen", () => {
    for (const to of TIP_SCREENS) {
      expect(SCREEN_TOURS[to].map((s) => s.id).sort()).toEqual(Object.keys(t.screenTips[to]).sort());
      expect(SCREEN_TOURS[to].length).toBeLessThanOrEqual(3);
    }
  });

  it.each(["escape", "skip"])("can be closed by %s", (how) => {
    render(<App />);
    open("progress");
    if (how === "skip") click(t.tour.skip);
    else fireEvent.keyDown(window, { key: "Escape" });
    expect(card()).toBeNull();
    expect(screenTipSeen("progress")).toBe(true);
  });

  it("keeps focus in the card and gives it back to the screen's title", () => {
    render(<App />);
    open("career");
    expect(card()!.contains(document.activeElement)).toBe(true);
    click(t.tour.skip);
    expect(document.activeElement?.textContent).toBe(t.career.career);
  });

  it("closes when the player leaves the screen, and does not come back", () => {
    render(<App />);
    open("plan");
    expect(card()).not.toBeNull();
    fireEvent.click(tabButton("train"));
    expect(card()).toBeNull();
    open("plan");
    expect(card()).toBeNull();
  });

  it("starts at the first step on each screen", () => {
    render(<App />);
    open("progress");
    click(t.tour.next);
    fireEvent.click(tabButton("train"));
    open("career");
    expect(title()).toBe(t.screenTips.career.totals.title);
  });

  it("works under StrictMode, on a phone", () => {
    phone = true;
    render(<StrictMode><App /></StrictMode>);
    open("leaderboard");
    expect(title()).toBe(t.screenTips.leaderboard.rank.title);
    expect(readAll()).toEqual([t.screenTips.leaderboard.rank.title]);
  });

  it("waits for the first tour to end", () => {
    localStorage.removeItem(TUTORIAL_KEY);
    localStorage.removeItem(`skill-tree:${football.id}`);
    render(<App />);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(title()).toBe(t.tour.steps.area.title);
    click(t.tour.skip);
    open("settings");
    expect(title()).toBe(t.screenTips.settings.options.title);
  });

  it("can be shown again from Settings, the next time each screen is opened", async () => {
    render(<App />);
    open("progress");
    click(t.tour.skip);
    open("settings");
    click(t.tour.skip);
    click(new RegExp(`^${t.settings.tips}`));
    await act(async () => {});
    expect(card()).toBeNull();
    expect(screen.getByText(t.settings.tipsReset)).toBeTruthy();
    fireEvent.click(tabButton("train"));
    open("progress");
    expect(card()).not.toBeNull();
  });
});
