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

const tree = () => activeTree(treesIn(language));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("App progressive tabs", () => {
  it("starts a new player with neither Plan nor Progress", () => {
    render(<App />);
    expect(screen.queryByRole("button", { name: t.tabs.plan })).toBeNull();
    expect(screen.queryByRole("button", { name: t.tabs.progress })).toBeNull();
  });

  it("keeps Plan and Progress for a player who already has practice days", () => {
    localStorage.setItem(`skill-tree:${tree().id}:practice-days`, JSON.stringify(["2026-01-05"]));
    render(<App />);
    expect(screen.getByRole("button", { name: t.tabs.plan })).not.toBeNull();
    expect(screen.getByRole("button", { name: t.tabs.progress })).not.toBeNull();
  });

  it("persists the reached stage so it survives losing the passed skills", () => {
    const skills = tree().skills.slice(0, 12).map((s) => s.id);
    localStorage.setItem(`skill-tree:${tree().id}`, JSON.stringify(skills));
    const first = render(<App />);
    expect(localStorage.getItem("skill-tree:stage-high:guest")).not.toBeNull();
    first.unmount();
    localStorage.removeItem(`skill-tree:${tree().id}`);
    render(<App />);
    expect(screen.getByRole("button", { name: t.tabs.plan })).not.toBeNull();
  });

  it("reveals the Plan tab when a skill is added to the plan", () => {
    const open = tree().skills.find((s) => s.routine && s.requires.length > 0)!;
    window.history.replaceState(null, "", skillUrl(window.location.href, open.id, tree().id));
    render(<App />);
    expect(screen.queryByRole("button", { name: t.tabs.plan })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(t.training.addToPlan) }));
    expect(screen.getByRole("button", { name: t.tabs.plan })).not.toBeNull();
    window.history.replaceState(null, "", "/");
  });
});
