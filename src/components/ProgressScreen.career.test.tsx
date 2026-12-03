// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Tree } from "../types";
import type { XpState } from "../lib/useXp";
import { ProgressScreen } from "./ProgressScreen";

const tree = { title: "Football", branches: [], skills: [], levels: [{ name: "Rookie", at: 0 }] } as unknown as Tree;
const xp = { total: 0, level: { level: 1, into: 0, span: 100, progress: 0 }, earned: [] } as unknown as XpState;
const base = {
  tree,
  done: new Set<string>(),
  playerLevelName: null,
  playerStep: 1,
  levelTestAhead: false,
  practiceDays: [],
  today: "2026-11-26",
  daysThisWeek: 0,
  weekCanCount: true,
  streakWeeks: 0,
  liftLog: [],
  onShare: () => {},
  hasProgress: true,
  xp,
} as unknown as Parameters<typeof ProgressScreen>[0];

afterEach(cleanup);

describe("ProgressScreen Career toggle", () => {
  it("switches between the overview and the Career view", () => {
    render(<ProgressScreen {...base} />);
    expect(screen.queryByRole("heading", { name: "Career totals" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Career" }));
    expect(screen.getByRole("heading", { name: "Career totals" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Career" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Overview" }));
    expect(screen.queryByRole("heading", { name: "Career totals" })).toBeNull();
  });
});
