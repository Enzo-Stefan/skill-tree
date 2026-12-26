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
  loading: false,
  status: "off" as "off" | "loading" | "ready" | "error",
}));

vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({
    configured: false,
    account: mocks.account,
    loading: mocks.loading,
    signInWithGoogle: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
  }),
}));

vi.mock("./lib/useCloudSync", () => ({
  useCloudSync: ({ apply }: { apply: (p: SavedProgress) => void }) => {
    mocks.apply = apply;
    return { status: mocks.status, flush: async () => {}, discard: () => {} };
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
  mocks.loading = false;
  mocks.status = "off";
});
afterEach(cleanup);

describe("App stage with synced progress", () => {
  it("does not jump a guest with a stored stage 0 when practice later arrives", () => {
    render(<App />);
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    expect(planTab()).toBeNull();
    expect(progressTab()).toBeNull();
  });

  it("raises the stage for a returning player whose cloud data arrives before the account is ready", () => {
    mocks.account = { id: "a", name: "A", email: null, avatarUrl: null };
    mocks.status = "loading";
    const view = render(<App />);
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    mocks.status = "ready";
    view.rerender(<App />);
    expect(planTab()).not.toBeNull();
    expect(progressTab()).not.toBeNull();
    expect(localStorage.getItem("skill-tree:stage-high:a")).toBe("4");
  });

  it("does not jump a new signed-in player when practice arrives after the account is ready", () => {
    mocks.account = { id: "a", name: "A", email: null, avatarUrl: null };
    mocks.status = "ready";
    render(<App />);
    expect(localStorage.getItem("skill-tree:stage-high:a")).toBe("0");
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    expect(planTab()).toBeNull();
  });

  it("writes no stage while the account is still loading", () => {
    mocks.loading = true;
    render(<App />);
    expect(localStorage.getItem("skill-tree:stage-high:guest")).toBeNull();
  });

  it("keeps a revealed tab and Show every feature when a guest signs in", () => {
    localStorage.setItem("skill-tree:stage-high:guest", "2");
    localStorage.setItem("skill-tree:show-all:guest", "1");
    const view = render(<App />);
    mocks.account = { id: "b", name: "B", email: null, avatarUrl: null };
    mocks.status = "ready";
    view.rerender(<App />);
    expect(planTab()).not.toBeNull();
    expect(localStorage.getItem("skill-tree:stage-high:b")).toBe("2");
    expect(localStorage.getItem("skill-tree:show-all:b")).toBe("1");
  });

  it("keeps a player with a stored stage from jumping when synced practice arrives", () => {
    localStorage.setItem("skill-tree:stage-high:guest", "1");
    render(<App />);
    expect(progressTab()).not.toBeNull();
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    expect(planTab()).toBeNull();
    expect(progressTab()).not.toBeNull();
  });

  it("redirect sign-in: a guest's own practice does not unlock every tab", () => {
    localStorage.setItem("skill-tree:football:practice-days", JSON.stringify(["2026-01-05"]));
    localStorage.setItem("skill-tree:stage-high:guest", "0");
    mocks.loading = true;
    const view = render(<App />);
    mocks.loading = false;
    mocks.account = { id: "b", name: "B", email: null, avatarUrl: null };
    mocks.status = "loading";
    view.rerender(<App />);
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    mocks.status = "ready";
    view.rerender(<App />);
    expect(localStorage.getItem("skill-tree:stage-high:b")).toBe("0");
  });

  it("redirect sign-in: a returning player who passed a skill as a guest still gets their tabs", () => {
    localStorage.setItem("skill-tree:stage-high:guest", "1");
    mocks.loading = true;
    const view = render(<App />);
    mocks.loading = false;
    mocks.account = { id: "b", name: "B", email: null, avatarUrl: null };
    mocks.status = "loading";
    view.rerender(<App />);
    act(() => mocks.apply!({ ...emptyProgress(), practiceDays: ["2026-01-05"] }));
    mocks.status = "ready";
    view.rerender(<App />);
    expect(localStorage.getItem("skill-tree:stage-high:b")).toBe("4");
  });

  it("redirect sign-in: the guest's Show every feature survives a failed first sync", () => {
    localStorage.setItem("skill-tree:stage-high:guest", "2");
    localStorage.setItem("skill-tree:show-all:guest", "1");
    mocks.loading = true;
    const view = render(<App />);
    mocks.loading = false;
    mocks.account = { id: "b", name: "B", email: null, avatarUrl: null };
    mocks.status = "error";
    view.rerender(<App />);
    mocks.status = "ready";
    view.rerender(<App />);
    expect(localStorage.getItem("skill-tree:show-all:b")).toBe("1");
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
