// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { football } from "./data/football";
import { nextSkill, saveProgress } from "./lib/progress";
import { t } from "./i18n";
import { saveScreenTipSeen, TIP_SCREENS } from "./lib/tutorial";
import App from "./App";

afterEach(cleanup);
  // A returning visitor: the first-visit tutorial has its own tests.
beforeEach(() => localStorage.setItem("skill-tree:tutorial-seen", "1"));

// jsdom has no matchMedia; "no" to everything keeps the phone layout and reduced motion off the test's path.
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const home = () => {
  window.history.replaceState(null, "", "/");
  return render(<App />);
};
const showAll = () => localStorage.setItem("skill-tree:show-all:guest", "1");
const continueButtons = () => screen.queryAllByRole("button", { name: t.hero.start });

beforeEach(() => localStorage.clear());
// The screen tips have their own tests.
beforeEach(() => TIP_SCREENS.forEach(saveScreenTipSeen));

describe("App More section", () => {
  it("has the area pill but no Strength handle", () => {
    home();
    fireEvent.click(document.querySelector(".train-more summary")!);
    expect(screen.queryByRole("button", { name: t.strengthPanel.handleLabel })).toBeNull();
    expect(document.querySelector(".area-row .area-pill")).not.toBeNull();
  });
});

describe("App tab direction", () => {
  it("marks which way the new screen travels, so it follows the tab bar highlight", () => {
    showAll();
    home();
    const content = () => document.querySelector(".content")!;
    fireEvent.click(screen.getByRole("button", { name: t.tabs.progress }));
    expect(content().getAttribute("data-dir")).toBe("next");
    fireEvent.click(screen.getByRole("button", { name: t.tabs.train }));
    expect(content().getAttribute("data-dir")).toBe("back");
  });
});

describe("App bottom bar", () => {
  it("has three tabs: Train, Progress and Menu", () => {
    showAll();
    home();
    const labels = [...document.querySelectorAll(".tabbar-item")].map((b) => b.textContent);
    expect(labels).toEqual([t.tabs.train, t.tabs.progress, t.tabs.menu]);
  });
});

describe("App bottom bar for a new player", () => {
  it("shows only Train and Menu until Progress unlocks", () => {
    home();
    const labels = [...document.querySelectorAll(".tabbar-item")].map((b) => b.textContent);
    expect(labels).toEqual([t.tabs.train, t.tabs.menu]);
  });
});

describe("App menu", () => {
  it("opens My plan, Career and Settings from the menu, each as its own screen", () => {
    showAll();
    home();
    for (const label of [t.tabs.plan, t.career.career, t.tabs.settings]) {
      fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
      fireEvent.click(screen.getByRole("button", { name: label }));
      expect(screen.getByRole("heading", { level: 1, name: label })).not.toBeNull();
    }
  });

  it("names the Career screen and keeps My achievements wired through the menu", () => {
    showAll();
    home();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.career.career }));
    expect(screen.getByRole("region", { name: t.career.career })).not.toBeNull();
    fireEvent.change(screen.getByLabelText(new RegExp(`^${t.ownAchievements.titleField}`)), { target: { value: "First pull-up" } });
    fireEvent.change(screen.getByLabelText(new RegExp(`^${t.ownAchievements.descriptionField}`)), { target: { value: "Strict, chin over the bar" } });
    fireEvent.click(screen.getByRole("button", { name: t.ownAchievements.add }));
    expect(screen.getByText("First pull-up")).not.toBeNull();
  });

  it("moves focus into a menu screen and back to its menu item", async () => {
    localStorage.setItem("skill-tree:tutorial-seen", "1");
    showAll();
    home();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.career.career }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: t.career.career }));
    window.history.back();
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: t.tabs.menu })).not.toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: t.career.career }));
  });

  it("gives a menu screen its own history entry, so Back returns to the menu and Forward reopens it", async () => {
    home();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
    expect(screen.getByRole("heading", { level: 1, name: t.tabs.settings })).not.toBeNull();
    window.history.back();
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: t.tabs.menu })).not.toBeNull());
    window.history.forward();
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: t.tabs.settings })).not.toBeNull());
  });

  it("leaves no dead history entry behind when a menu screen is left through the tab bar", async () => {
    home();
    const push = vi.spyOn(window.history, "pushState");
    const back = vi.spyOn(window.history, "back");
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
      fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
      fireEvent.click(screen.getByRole("button", { name: t.tabs.train }));
      await waitFor(() => expect(back).toHaveBeenCalledTimes(i + 1));
      expect(screen.getByRole("button", { name: t.tabs.train }).getAttribute("aria-current")).toBe("page");
    }
    expect(push).toHaveBeenCalledTimes(3);
    expect(back).toHaveBeenCalledTimes(3);
  });

  it("replaces instead of popping when a menu screen hands off in code, so a following push keeps its place", () => {
    home();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
    const back = vi.spyOn(window.history, "back");
    const replace = vi.spyOn(window.history, "replaceState");
    fireEvent.click(screen.getByText(t.settings.tutorial));
    expect(back).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(expect.objectContaining({ menuScreen: null }), "");
  });

  it("opens the Leaderboard from the menu when the tree has one", () => {
    showAll();
    home();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.menu }));
    fireEvent.click(screen.getByRole("button", { name: t.leaderboard.title }));
    expect(screen.getByRole("heading", { level: 1, name: t.leaderboard.title })).not.toBeNull();
    expect(screen.getByRole("button", { name: t.tabs.menu }).getAttribute("aria-current")).toBe("page");
  });
});

describe("App continue button", () => {
  it("is absent for a new player", () => {
    home();
    expect(continueButtons()).toHaveLength(0);
  });

  it("is the one Continue button on home for a returning player, and it opens the next skill", () => {
    const done = new Set([football.skills.find((s) => s.requires.length === 0)!.id]);
    const next = nextSkill(football, done)!;
    saveProgress(football.id, done);
    home();
    expect(continueButtons()).toHaveLength(1);
    expect(document.getElementById("hero-next")!.textContent).toContain(next.name);
    expect(document.querySelector(".panel")).toBeNull();
    fireEvent.click(continueButtons()[0]);
    expect(document.querySelector(".panel h2")?.textContent).toBe(next.name);
  });
});

describe("App areas continue button", () => {
  it("goes back to Train and opens the next skill", () => {
    const done = new Set([football.skills.find((s) => s.requires.length === 0)!.id]);
    const next = nextSkill(football, done)!;
    saveProgress(football.id, done);
    home();
    fireEvent.click(document.querySelector(".train-more summary")!);
    fireEvent.click(document.querySelector(".area-row .area-pill")!);
    expect(screen.getByRole("heading", { level: 1, name: t.areas.title })).not.toBeNull();
    expect(document.querySelector(".panel")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.areas.continueTo(next.name) }));
    expect(screen.queryByRole("heading", { level: 1, name: t.areas.title })).toBeNull();
    expect(screen.getByRole("button", { name: t.tabs.train }).getAttribute("aria-current")).toBe("page");
    expect(document.querySelector(".panel h2")?.textContent).toBe(next.name);
  });
});

describe("App challenges", () => {
  it("are listed in Progress and nowhere on home or in Skills", () => {
    showAll();
    home();
    expect(screen.queryByRole("heading", { name: t.dashboard.challenges })).toBeNull();
    fireEvent.click(document.querySelector(".train-more summary")!);
    expect(screen.queryByRole("heading", { name: t.dashboard.challenges })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.progress }));
    expect(screen.getByRole("heading", { name: t.dashboard.challenges })).not.toBeNull();
  });
});

describe("App home screen", () => {
  it("opens on 'what do you want to train?', with the areas to pick and no level popup", () => {
    home();
    expect(screen.getByRole("heading", { name: t.chooser.areaTitle })).not.toBeNull();
    expect(screen.getByRole("button", { name: t.tabs.train }).getAttribute("aria-current")).toBe("page");
    expect(document.querySelectorAll(".chooser-card.area").length).toBeGreaterThan(0);
    expect(screen.queryByRole("dialog", { name: t.levelPicker.title })).toBeNull();
  });

  it("opens a shared skill link on the skill itself, not on the home screen", () => {
    window.history.replaceState(null, "", "/?skill=root");
    render(<App />);
    expect(screen.queryByRole("heading", { name: t.chooser.areaTitle })).toBeNull();
    window.history.replaceState(null, "", "/");
  });
});
