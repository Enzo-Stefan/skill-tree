// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "./i18n";
import App from "./App";

afterEach(cleanup);

// jsdom has no matchMedia; "no" to everything keeps the phone layout and reduced motion off the test's path.
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

describe("App Strength handle", () => {
  it("shows the Strength handle next to the area pill in the Skills header and opens the panel", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: t.tabs.train }));
    const handle = screen.getByRole("button", { name: t.strengthPanel.handleLabel });
    const row = handle.closest(".area-row");
    expect(row).not.toBeNull();
    expect(row?.querySelector(".area-pill")).not.toBeNull();
    fireEvent.click(handle);
    expect(screen.getByRole("dialog", { name: t.strengthPanel.title })).not.toBeNull();
  });
});

describe("App tab direction", () => {
  it("marks which way the new screen travels, so it follows the tab bar highlight", () => {
    render(<App />);
    const content = () => document.querySelector(".content")!;
    fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
    expect(content().getAttribute("data-dir")).toBe("next");
    fireEvent.click(screen.getByRole("button", { name: t.tabs.areas }));
    expect(content().getAttribute("data-dir")).toBe("back");
  });
});

describe("App home screen", () => {
  it("opens on 'what do you want to train?', with the sections of the area and no level popup", () => {
    window.history.replaceState(null, "", "/");
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: t.areas.title })).not.toBeNull();
    expect(screen.getByRole("button", { name: t.tabs.areas }).getAttribute("aria-current")).toBe("page");
    expect(screen.getAllByRole("tab").length).toBeGreaterThan(1);
    expect(screen.queryByRole("dialog", { name: t.levelPicker.title })).toBeNull();
  });

  it("opens a shared skill link on the skill itself, not on the home screen", () => {
    window.history.replaceState(null, "", "/?skill=root");
    render(<App />);
    expect(screen.queryByRole("heading", { level: 1, name: t.areas.title })).toBeNull();
    window.history.replaceState(null, "", "/");
  });
});
