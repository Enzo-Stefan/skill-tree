// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Auth } from "../auth/useAuth";
import type { LeaderboardProfileState } from "../lib/useLeaderboardProfile";
import { t } from "../i18n";
import { THEME_KEY } from "../lib/theme";
import { SettingsScreen } from "./SettingsScreen";

afterEach(cleanup);

const auth: Auth = {
  configured: true,
  loading: false,
  account: { id: "u1", name: "Sam", email: null, avatarUrl: null },
  signInWithGoogle: async () => null,
  signOut: async () => {},
  deleteAccount: async () => null,
};

function renderSettings(leaderboard: LeaderboardProfileState) {
  render(
    <SettingsScreen
      auth={auth}
      treeName="Football"
      onCopy={vi.fn()}
      onReset={vi.fn()}
      onLanguage={vi.fn()}
      onDeleted={vi.fn()}
      leaderboard={leaderboard}
      onEditProfile={vi.fn()}
      onMessage={vi.fn()}
    />,
  );
}

describe("SettingsScreen privacy", () => {
  it("links to the privacy policy", () => {
    renderSettings({ profile: null, loading: false, error: false, retry: vi.fn(), save: vi.fn(), leave: vi.fn() });
    expect(screen.getByRole("link", { name: new RegExp(t.settings.privacy) }).getAttribute("href")).toBe("/privacy.html");
  });
});

describe("SettingsScreen leaderboard profile error", () => {
  const profile = { displayName: "Sam", countryCode: null, hemisphere: null, leaderboardOptIn: true };

  it("shows the error row, hides Leave, and Retry calls retry", () => {
    const retry = vi.fn();
    renderSettings({ profile, loading: false, error: true, retry, save: vi.fn(), leave: vi.fn() });
    expect(screen.queryByText(t.leaderboardProfile.leave)).toBeNull();
    fireEvent.click(screen.getByText(t.leaderboardProfile.loadFailed));
    expect(screen.getByText(t.leaderboardProfile.retry)).toBeTruthy();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("shows Leave when there is no error", () => {
    renderSettings({ profile, loading: false, error: false, retry: vi.fn(), save: vi.fn(), leave: vi.fn() });
    expect(screen.getByText(t.leaderboardProfile.leave)).toBeTruthy();
  });
});

describe("SettingsScreen appearance", () => {
  const profile = { displayName: "Sam", countryCode: null, hemisphere: null, leaderboardOptIn: false };

  it("is a radio group that starts on Auto and applies a click or arrow key at once", () => {
    renderSettings({ profile, loading: false, error: false, retry: vi.fn(), save: vi.fn(), leave: vi.fn() });
    const group = screen.getByRole("radiogroup", { name: t.settings.appearance });
    const [auto, light, dark] = within(group).getAllByRole("radio");
    expect(auto.getAttribute("aria-checked")).toBe("true");
    expect([auto, light, dark].map((r) => r.tabIndex)).toEqual([0, -1, -1]);

    fireEvent.click(light);
    expect(light.getAttribute("aria-checked")).toBe("true");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_KEY)).toBe("light");

    fireEvent.keyDown(light, { key: "ArrowDown" });
    expect(dark.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(dark);
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("offers no profile editing while the profile is loading", () => {
    renderSettings({ profile: null, loading: true, error: false, retry: vi.fn(), save: vi.fn(), leave: vi.fn() });
    expect(screen.queryByText(t.leaderboardProfile.status.off)).toBeNull();
  });
});
