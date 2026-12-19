// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "./i18n";
import { emptyProgress, type SavedProgress } from "./lib/cloud";
import App from "./App";

vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const mocks = vi.hoisted(() => ({
  account: null as { id: string; name: string; email: string | null; avatarUrl: string | null } | null,
  apply: null as ((p: SavedProgress) => void) | null,
}));

vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    configured: false,
    account: mocks.account,
    loading: false,
    signInWithGoogle: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
  }),
}));

vi.mock("./lib/useCloudSync", () => ({
  useCloudSync: ({ apply }: { apply: (p: SavedProgress) => void }) => {
    mocks.apply = apply;
    return { status: "off", flush: async () => {}, discard: () => {} };
  },
}));

const menuButton = () => screen.getByRole("button", { name: new RegExp(`^${t.tabs.menu}`) });
const planTab = () => {
  fireEvent.click(menuButton());
  return screen.queryByRole("button", { name: new RegExp(`^${t.tabs.plan}`) });
};
const progressTab = () => screen.queryByRole("button", { name: new RegExp(`^${t.tabs.progress}`) });

beforeEach(() => {
  localStorage.clear();
  mocks.account = null;
  mocks.apply = null;
});
afterEach(cleanup);

describe("App stage with synced progress", () => {
  it("raises the stage when synced practice arrives for a player with no stored stage", () => {
    render(<App />);
    expect(planTab()).toBeNull();
    expect(progressTab()).toBeNull();
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    expect(planTab()).not.toBeNull();
    expect(progressTab()).not.toBeNull();
  });

  it("keeps a player with a stored stage from jumping when synced practice arrives", () => {
    localStorage.setItem("skill-tree:stage-high:guest", "1");
    render(<App />);
    expect(progressTab()).not.toBeNull();
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    expect(planTab()).toBeNull();
    expect(progressTab()).not.toBeNull();
  });

  it("falls back to Train when an account switch hides the open tab", () => {
    mocks.account = { id: "a", name: "A", email: null, avatarUrl: null };
    localStorage.setItem("skill-tree:stage-high:a", "4");
    const view = render(<App />);
    fireEvent.click(planTab()!);
    expect(screen.getByRole("heading", { level: 1, name: t.tabs.plan })).not.toBeNull();
    mocks.account = null;
    view.rerender(<App />);
    expect(screen.queryByRole("heading", { level: 1, name: t.tabs.plan })).toBeNull();
    const current = screen.getAllByRole("button").filter((b) => b.getAttribute("aria-current") === "page");
    expect(current.map((b) => b.textContent)).toEqual([expect.stringContaining(t.tabs.train)]);
  });
});
