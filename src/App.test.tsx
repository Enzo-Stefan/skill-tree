// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "./i18n";
import App from "./App";

afterEach(cleanup);
  // A returning visitor: the first-visit tutorial has its own tests.
beforeEach(() => localStorage.setItem("skill-tree:tutorial-seen", "1"));

// jsdom has no matchMedia; "no" to everything keeps the phone layout and reduced motion off the test's path.
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

describe("App Strength handle", () => {
  it("shows the Strength handle next to the area pill under More and opens the panel", () => {
    render(<App />);
    fireEvent.click(document.querySelector(".train-more summary")!);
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
