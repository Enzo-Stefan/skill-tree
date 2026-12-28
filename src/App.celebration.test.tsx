// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { football } from "./data/football";
import { loadCelebrated, passCelebration } from "./lib/celebration";
import { loadProgress, saveProgress } from "./lib/progress";
import { t } from "./i18n";
import { saveScreenTipSeen, TIP_SCREENS } from "./lib/tutorial";
import App from "./App";

vi.mock("./components/TestMode", () => ({
  TestMode: ({ onPassed }: { onPassed: () => void }) => (
    <button type="button" onClick={onPassed}>
      mock-pass
    </button>
  ),
}));

beforeEach(() => {
  localStorage.clear();
  // A returning visitor: the first-visit tutorial has its own tests.
  localStorage.setItem("skill-tree:tutorial-seen", "1");
  TIP_SCREENS.forEach(saveScreenTipSeen);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const branch = football.branches[0];
const inBranch = football.skills.filter((s) => s.branch === branch.id);
const last = inBranch.find((s) => !inBranch.some((o) => o.requires.includes(s.id)))!;
const before = new Set(football.skills.filter((s) => s.requires.length === 0 || (s.branch === branch.id && s !== last)).map((s) => s.id));

describe("App celebration", () => {
  it("keeps the toast's Undo working from another tab", async () => {
    saveProgress(football.id, before);
    window.history.replaceState(null, "", `/?skill=${last.id}`);
    const { container } = render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    const tab = [...container.querySelectorAll<HTMLButtonElement>(".tabbar-item")].find((b) => b.textContent?.includes(t.tabs.progress))!;
    fireEvent.click(tab);
    fireEvent.click(screen.getByRole("button", { name: t.app.undoPass(last.name) }));
    expect(loadProgress(football).has(last.id)).toBe(false);
    expect(document.activeElement).toBe(tab);
    await waitFor(() => expect(container.querySelector(".toast")?.textContent).toContain(t.app.undone(last.name)));
  });

  it("is quiet on load, celebrates a completed branch on a real pass, and drops it on undo", () => {
    saveProgress(football.id, before);
    window.history.replaceState(null, "", `/?skill=${last.id}`);
    const { container } = render(<App />);
    const quiet = () => expect(container.querySelector(".celebration, .fx-done, .fx-unlock")).toBeNull();
    quiet();
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    expect(container.querySelector(".celebration")?.textContent).toContain(branch.name);
    expect(container.querySelector(".fx-done")?.getAttribute("data-skill-id")).toBe(last.id);
    expect(container.querySelector(".toast")?.textContent).toContain(t.celebration.branchComplete(branch.name));
    fireEvent.click(screen.getByRole("button", { name: t.app.undoPass(last.name) }));
    quiet();
  });

  const passLast = () => {
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
  };
  const start = (done: Set<string>, skillId: string) => {
    saveProgress(football.id, done);
    window.history.replaceState(null, "", `/?skill=${skillId}`);
    return render(<App />).container;
  };
  const tab = (name: string) => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${name}`) }));

  it("does not show the branch card again after undo and re-pass", () => {
    const container = start(before, last.id);
    passLast();
    expect(container.querySelector(".celebration")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.app.undoPass(last.name) }));
    passLast();
    expect(container.querySelector(".fx-done")).not.toBeNull();
    expect(container.querySelector(".celebration")).toBeNull();
  });

  it("ends the celebration when the tab changes", () => {
    const container = start(before, last.id);
    passLast();
    tab(t.tabs.progress);
    expect(container.querySelector(".celebration")).toBeNull();
    tab(t.tabs.train);
    expect(container.querySelector(".celebration, .fx-done")).toBeNull();
  });

  it("ends on reset, and forgets what was celebrated", () => {
    const container = start(before, last.id);
    passLast();
    tab(t.tabs.menu);
    tab(t.tabs.settings);
    fireEvent.click(screen.getByText(t.settings.reset));
    fireEvent.click(screen.getByText(t.header.resetConfirm));
    expect(container.querySelector(".celebration")).toBeNull();
    expect(loadCelebrated(football.id).size).toBe(0);
  });

  it("shows a card for a new rank alone", () => {
    const rank = football.levels.find((l) => l.at > 1)!;
    const done = new Set<string>();
    while (done.size < rank.at - 1) {
      const open = football.skills.filter((s) => !done.has(s.id) && s.requires.every((r) => done.has(r)));
      done.add(open.sort((a, b) => a.row - b.row)[0].id);
    }
    const next = football.skills.find((s) => !done.has(s.id) && s.requires.every((r) => done.has(r)))!;
    expect(passCelebration(football, done, next.id)).toMatchObject({ branch: null, rank: rank.name });
    const container = start(done, next.id);
    const passed = screen.queryAllByRole("button", { name: t.panel.passed })[0];
    if (passed) fireEvent.click(passed);
    else passLast();
    const card = container.querySelector(".celebration")!;
    expect(card.textContent).toBe(`${t.celebration.rank}${rank.name}`);
  });
});
