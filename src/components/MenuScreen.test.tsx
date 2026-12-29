// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "../i18n";
import { MenuScreen } from "./MenuScreen";

afterEach(cleanup);

describe("MenuScreen", () => {
  it("opens each screen it lists", () => {
    const onOpen = vi.fn();
    render(<MenuScreen showLeaderboard onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: t.tabs.stats }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.plan }));
    fireEvent.click(screen.getByRole("button", { name: t.career.career }));
    fireEvent.click(screen.getByRole("button", { name: t.leaderboard.title }));
    fireEvent.click(screen.getByRole("button", { name: t.tabs.settings }));
    expect(onOpen.mock.calls.map((c) => c[0])).toEqual(["stats", "plan", "career", "leaderboard", "settings"]);
  });

  it("hides the Leaderboard row when the tree has no leaderboard", () => {
    render(<MenuScreen showLeaderboard={false} onOpen={() => {}} />);
    expect(screen.queryByRole("button", { name: t.leaderboard.title })).toBeNull();
    expect(screen.getByRole("button", { name: t.tabs.settings })).not.toBeNull();
  });
});
