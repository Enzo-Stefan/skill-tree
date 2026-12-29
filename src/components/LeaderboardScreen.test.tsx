// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Auth } from "../auth/useAuth";
import type { LeaderboardRow, Tree } from "../types";
import { t } from "../i18n";
import { LeaderboardScreen } from "./LeaderboardScreen";

vi.mock("../auth/client", () => ({ loadSupabase: vi.fn(async () => ({ rpc: vi.fn(), auth: { getSession: vi.fn(async () => ({ data: { session: { user: {} } } })) } })) }));
vi.mock("../lib/leaderboardApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/leaderboardApi")>()),
  fetchLeaderboard: vi.fn(),
  reportRow: vi.fn(),
}));

afterEach(cleanup);

const auth: Auth = {
  configured: true,
  loading: false,
  account: { id: "u1", name: "Sam", email: null, avatarUrl: null },
  signInWithGoogle: async () => null,
  signOut: async () => {},
  deleteAccount: async () => null,
};
const tree = { id: "other", title: "Other", tagline: "", branches: [], skills: [], levels: [] } as Tree;

function renderScreen(onRetryProfile = vi.fn()) {
  render(
    <LeaderboardScreen
      tree={tree}
      auth={auth}
      profile={null}
      profileLoading={false}
      profileError
      onRetryProfile={onRetryProfile}
      onBack={vi.fn()}
      onEditProfile={vi.fn()}
      onSignIn={vi.fn()}
      onMessage={vi.fn()}
    />,
  );
  return onRetryProfile;
}

describe("LeaderboardScreen profile load error", () => {
  it("shows the error and Retry, and hides the Join card", () => {
    renderScreen();
    expect(screen.getByRole("alert").textContent).toBe(t.leaderboardProfile.loadFailed);
    expect(screen.getByRole("button", { name: t.leaderboardProfile.retry })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.leaderboard.join })).toBeNull();
  });

  it("calls onRetryProfile when Retry is clicked", () => {
    const onRetry = renderScreen();
    fireEvent.click(screen.getByRole("button", { name: t.leaderboardProfile.retry }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("LeaderboardScreen report buttons", () => {
  const board = { id: "football", title: "Football", tagline: "", branches: [], skills: [], levels: [] } as Tree;
  const base = { countryCode: null, skills: 2, levelStep: 1, bestSprint: null };
  const others: LeaderboardRow = { ...base, rank: 1, rowKey: "row-other", displayName: "Ana", isMe: false };
  const mine: LeaderboardRow = { ...base, rank: 2, rowKey: "row-me", displayName: "Sam", isMe: true };

  it("gives every other row a Report button and none to the viewer's own row", async () => {
    const { fetchLeaderboard } = await import("../lib/leaderboardApi");
    vi.mocked(fetchLeaderboard).mockResolvedValue({ top: [others, mine], me: null });
    render(
      <LeaderboardScreen
        tree={board}
        auth={auth}
        profile={null}
        profileLoading={false}
        profileError={false}
        onRetryProfile={vi.fn()}
        onBack={vi.fn()}
        onEditProfile={vi.fn()}
        onSignIn={vi.fn()}
        onMessage={vi.fn()}
      />,
    );
    expect(await screen.findByText("Ana")).toBeTruthy();
    expect(screen.getByRole("button", { name: t.leaderboard.reportTitle("Ana") })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.leaderboard.reportTitle("Sam") })).toBeNull();
    expect(screen.getByText(t.leaderboard.you).closest("li")?.querySelector("button")).toBeNull();
  });

  it("closes the dialog after a send and passes the thanks message up", async () => {
    const { fetchLeaderboard, reportRow } = await import("../lib/leaderboardApi");
    vi.mocked(fetchLeaderboard).mockResolvedValue({ top: [others], me: null });
    vi.mocked(reportRow).mockResolvedValue();
    const onMessage = vi.fn();
    render(
      <LeaderboardScreen
        tree={board}
        auth={auth}
        profile={null}
        profileLoading={false}
        profileError={false}
        onRetryProfile={vi.fn()}
        onBack={vi.fn()}
        onEditProfile={vi.fn()}
        onSignIn={vi.fn()}
        onMessage={onMessage}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: t.leaderboard.reportTitle("Ana") }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "looks fake" } });
    fireEvent.click(screen.getByRole("button", { name: t.leaderboard.reportSend }));
    await waitFor(() => expect(onMessage).toHaveBeenCalledWith(t.leaderboard.reportSent));
    expect(reportRow).toHaveBeenCalledWith(expect.anything(), "row-other", "looks fake");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("LeaderboardScreen loading and failure", () => {
  const board = { id: "football", title: "Football", tagline: "", branches: [], skills: [], levels: [] } as Tree;

  function show(who: Auth) {
    render(
      <LeaderboardScreen
        tree={board}
        auth={who}
        profile={null}
        profileLoading={false}
        profileError={false}
        onRetryProfile={vi.fn()}
        onBack={vi.fn()}
        onEditProfile={vi.fn()}
        onSignIn={vi.fn()}
        onMessage={vi.fn()}
      />,
    );
  }

  it("shows placeholder rows while the saved session is being restored", () => {
    show({ ...auth, loading: true, account: null });
    expect(screen.getByRole("status").textContent).toBe(t.leaderboard.loading);
    expect(screen.queryByRole("button", { name: t.leaderboard.signIn })).toBeNull();
  });

  it("loads again by itself when the connection comes back after a failure", async () => {
    const { fetchLeaderboard } = await import("../lib/leaderboardApi");
    vi.mocked(fetchLeaderboard).mockReset();
    vi.mocked(fetchLeaderboard).mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ top: [], me: null });
    show(auth);
    expect((await screen.findByRole("alert")).textContent).toBe(t.leaderboard.loadFailed);
    fireEvent(window, new Event("online"));
    expect(await screen.findByText(t.leaderboard.empty)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetchLeaderboard).toHaveBeenCalledTimes(2);
  });

  // The CI flake: the connection came back after the error was on screen but before the listener was attached.
  it("is already listening for the connection when the failure appears", async () => {
    const { fetchLeaderboard } = await import("../lib/leaderboardApi");
    vi.mocked(fetchLeaderboard).mockReset();
    vi.mocked(fetchLeaderboard).mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ top: [], me: null });
    let reconnected = false;
    const observer = new MutationObserver(() => {
      if (reconnected || !screen.queryByRole("alert")) return;
      reconnected = true;
      window.dispatchEvent(new Event("online"));
    });
    observer.observe(document.body, { childList: true, subtree: true });
    show(auth);
    expect(await screen.findByText(t.leaderboard.empty)).toBeTruthy();
    observer.disconnect();
    expect(fetchLeaderboard).toHaveBeenCalledTimes(2);
  });
});
