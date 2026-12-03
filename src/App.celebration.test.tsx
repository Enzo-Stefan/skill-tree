// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "./data/football";
import { loadProgress, saveProgress } from "./lib/progress";
import { t } from "./i18n";
import App from "./App";

// The last skill of a branch is passed by its test: stand in for test mode with one button.
vi.mock("./components/TestMode", () => ({
  TestMode: ({ onPassed }: { onPassed: () => void }) => (
    <button type="button" onClick={onPassed}>
      mock-pass
    </button>
  ),
}));

beforeEach(() => {
  localStorage.clear();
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
  it("keeps the toast's Undo working from another tab", () => {
    saveProgress(football.id, before);
    window.history.replaceState(null, "", `/?skill=${last.id}`);
    const { container } = render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: t.testMode.open })[0]);
    fireEvent.click(screen.getByText("mock-pass"));
    const tab = [...container.querySelectorAll<HTMLButtonElement>(".tabbar-item")].find((b) => b.textContent?.includes(t.tabs.progress))!;
    fireEvent.click(tab);
    fireEvent.click(screen.getByRole("button", { name: t.app.undoPass(last.name) }));
    expect(container.querySelector(".toast")?.textContent).toContain(t.app.undone(last.name));
    expect(loadProgress(football).has(last.id)).toBe(false);
    expect(document.activeElement).toBe(tab);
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
});
