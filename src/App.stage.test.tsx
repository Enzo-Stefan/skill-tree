// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { language, t } from "./i18n";
import { treesIn } from "./data";
import { activeTree } from "./lib/activeTree";
import { skillUrl } from "./lib/skillLink";
import App from "./App";

vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

vi.mock("./components/TestMode", () => ({
  TestMode: ({ onPassed }: { onPassed: () => void }) => (
    <button type="button" onClick={onPassed}>
      mock-pass
    </button>
  ),
}));

const menuTab = () => screen.getByRole("button", { name: new RegExp(`^${t.tabs.menu}`) });
const menuEntry = (name: string) => {
  fireEvent.click(menuTab());
  return screen.queryByRole("button", { name: new RegExp(`^${name}`) });
};
const barTabs = () => [...document.querySelectorAll(".tabbar-item")].map((b) => b.getAttribute("data-tab"));

const tree = () => activeTree(treesIn(language));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("App progressive tabs", () => {
  it("starts a new player with neither Plan nor Progress", () => {
    render(<App />);
    expect(barTabs()).toEqual(["train", "menu"]);
    expect(menuEntry(t.tabs.plan)).toBeNull();
    expect(menuEntry(t.tabs.settings)).not.toBeNull();
  });

  it("keeps Plan and Progress for a player who already has practice days", () => {
    localStorage.setItem(`skill-tree:${tree().id}:practice-days`, JSON.stringify(["2026-01-05"]));
    render(<App />);
    expect(barTabs()).toEqual(["train", "progress", "menu"]);
    expect(menuEntry(t.tabs.plan)).not.toBeNull();
  });

  it("persists the reached stage so it survives losing the passed skills", () => {
    const skills = tree().skills.slice(0, 12).map((s) => s.id);
    localStorage.setItem(`skill-tree:${tree().id}`, JSON.stringify(skills));
    const first = render(<App />);
    expect(localStorage.getItem("skill-tree:stage-high:guest")).not.toBeNull();
    first.unmount();
    localStorage.removeItem(`skill-tree:${tree().id}`);
    render(<App />);
    expect(menuEntry(t.tabs.plan)).not.toBeNull();
  });

  it("reveals the Plan tab when a skill is added to the plan", () => {
    const open = tree().skills.find((s) => s.routine && s.requires.length > 0)!;
    window.history.replaceState(null, "", skillUrl(window.location.href, open.id, tree().id));
    render(<App />);
    expect(menuEntry(t.tabs.plan)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.tabs.train }));
    expect(menuTab().querySelector(".tabbar-new")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(t.training.addToPlan) }));
    expect(menuTab().querySelector(".tabbar-new")).not.toBeNull();
    expect(menuEntry(t.tabs.plan)).not.toBeNull();
    expect(menuTab().querySelector(".tabbar-new")).toBeNull();
    expect(screen.getByRole("button", { name: new RegExp(`^${t.tabs.plan}`) }).querySelector(".tabbar-new")).not.toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("keeps Career out of the Menu until stage 3 and lists it with the player card", () => {
    localStorage.setItem("skill-tree:stage-high:guest", "2");
    render(<App />);
    expect(menuEntry(t.career.career)).toBeNull();
    cleanup();
    localStorage.setItem("skill-tree:stage-high:guest", "3");
    render(<App />);
    expect(menuEntry(t.career.career)).not.toBeNull();
  });

  it("still hides Plan after a first pass and a reload", () => {
    const first = tree().skills.find((s) => s.requires.length === 0)!;
    window.history.replaceState(null, "", skillUrl(window.location.href, first.id, tree().id));
    const view = render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    view.unmount();
    render(<App />);
    expect(screen.queryByRole("button", { name: t.tabs.plan })).toBeNull();
    expect(localStorage.getItem("skill-tree:stage-high:guest")).toBe("1");
    window.history.replaceState(null, "", "/");
  });

  it("keeps a new player's first pass from counting as past activity", () => {
    const first = tree().skills.find((s) => s.requires.length === 0)!;
    window.history.replaceState(null, "", skillUrl(window.location.href, first.id, tree().id));
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    expect(localStorage.getItem(`skill-tree:${tree().id}:practice-days`)).not.toBeNull();
    expect(screen.queryByRole("button", { name: t.tabs.plan })).toBeNull();
    expect(localStorage.getItem("skill-tree:stage-high:guest")).toBe("1");
    window.history.replaceState(null, "", "/");
  });

  it("clears the new dot on a tab once it is opened", () => {
    const first = tree().skills.find((s) => s.requires.length === 0)!;
    window.history.replaceState(null, "", skillUrl(window.location.href, first.id, tree().id));
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    const progress = () => screen.getByRole("button", { name: new RegExp(t.tabs.progress) });
    expect(progress().querySelector(".tabbar-new")).not.toBeNull();
    fireEvent.click(progress());
    expect(progress().querySelector(".tabbar-new")).toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("clears the Progress dot when the same stats are opened from Menu", () => {
    const first = tree().skills.find((s) => s.requires.length === 0)!;
    window.history.replaceState(null, "", skillUrl(window.location.href, first.id, tree().id));
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    const dot = () => document.querySelector('.tabbar [data-tab="progress"] .tabbar-new');
    expect(dot()).not.toBeNull();
    fireEvent.click(menuTab());
    fireEvent.click(document.querySelector<HTMLElement>('.menu-item[data-tab="stats"]')!);
    expect(dot()).toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("puts the new dot on Menu and on the entry that unlocked, and clears Menu's once it is opened", () => {
    const chain: string[] = [];
    while (chain.length < 3) chain.push(tree().skills.find((s) => !chain.includes(s.id) && s.requires.every((r) => chain.includes(r)))!.id);
    const third = tree().skills.find((s) => s.id === chain[2])!;
    const roots = chain.slice(0, 2);
    localStorage.setItem("skill-tree:stage-high:guest", "1");
    localStorage.setItem(`skill-tree:${tree().id}`, JSON.stringify(roots));
    window.history.replaceState(null, "", skillUrl(window.location.href, third.id, tree().id));
    render(<App />);
    expect(menuTab().querySelector(".tabbar-new")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    expect(menuTab().querySelector(".tabbar-new")).not.toBeNull();
    fireEvent.click(menuTab());
    expect(menuTab().querySelector(".tabbar-new")).toBeNull();
    const plan = () => screen.getByRole("button", { name: new RegExp(`^${t.tabs.plan}`) });
    expect(plan().querySelector(".tabbar-new")).not.toBeNull();
    fireEvent.click(plan());
    fireEvent.click(menuTab());
    expect(plan().querySelector(".tabbar-new")).toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("announces the show-all switch as on or off", () => {
    render(<App />);
    fireEvent.click(menuEntry(t.tabs.settings)!);
    const showAll = () => screen.getByRole("switch", { name: new RegExp(t.settings.showAll) });
    expect(showAll().getAttribute("aria-checked")).toBe("false");
    expect(showAll().getAttribute("aria-current")).toBeNull();
    fireEvent.click(showAll());
    expect(showAll().getAttribute("aria-checked")).toBe("true");
  });

  it("shows no new dot for tabs the player already sees through show-all", () => {
    const chain: string[] = [];
    while (chain.length < 3) chain.push(tree().skills.find((s) => !chain.includes(s.id) && s.requires.every((r) => chain.includes(r)))!.id);
    const third = tree().skills.find((s) => s.id === chain[2])!;
    localStorage.setItem("skill-tree:stage-high:guest", "1");
    localStorage.setItem("skill-tree:show-all:guest", "1");
    localStorage.setItem(`skill-tree:${tree().id}`, JSON.stringify(chain.slice(0, 2)));
    window.history.replaceState(null, "", skillUrl(window.location.href, third.id, tree().id));
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    expect(document.querySelector(".tabbar-new")).toBeNull();
    window.history.replaceState(null, "", "/");
  });

  it("shows every tab while the show-all switch is on", () => {
    render(<App />);
    fireEvent.click(menuEntry(t.tabs.settings)!);
    const showAll = () => screen.getByRole("switch", { name: new RegExp(t.settings.showAll) });
    fireEvent.click(showAll());
    expect(barTabs()).toEqual(["train", "progress", "menu"]);
    expect(menuEntry(t.tabs.plan)).not.toBeNull();
    fireEvent.click(menuEntry(t.tabs.settings)!);
    fireEvent.click(showAll());
    expect(barTabs()).toEqual(["train", "menu"]);
    expect(menuEntry(t.tabs.plan)).toBeNull();
  });
});
