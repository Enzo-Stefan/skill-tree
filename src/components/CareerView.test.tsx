// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { football } from "../data/football";
import type { RatingSnapshot } from "../lib/ratingHistory";
import { CareerView } from "./CareerView";

afterEach(cleanup);

const branchId = football.branches[0].id;
const snapshot = (week: string, value: number): RatingSnapshot => ({ week, ratings: { [branchId]: value }, overall: value, at: `${week}T00:00:00Z` });

const base = {
  tree: football,
  done: new Set<string>(),
  practiceDays: [],
  today: "2026-11-26",
  sessions: [],
  results: [],
  playerLevelId: null,
  xpEvents: [],
  ratingHistory: [],
  liftLog: [],
} as unknown as Parameters<typeof CareerView>[0];

describe("CareerView", () => {
  it("shows the totals and the ranks", () => {
    render(<CareerView {...base} />);
    expect(screen.getByRole("heading", { name: "Career totals" })).toBeTruthy();
    expect(screen.getAllByText("Before tracking").length).toBeGreaterThan(0);
  });

  it("draws a single rating snapshot as a round dot, not a stretched circle", () => {
    const { container } = render(<CareerView {...base} ratingHistory={[snapshot("2026-11-16", 40)]} />);
    const dot = container.querySelector(".career-lines svg line");
    expect(dot).not.toBeNull();
    expect(dot?.getAttribute("stroke-linecap")).toBe("round");
    expect(container.querySelector(".career-lines svg circle")).toBeNull();
  });

  it("draws a polyline for two or more snapshots", () => {
    const { container } = render(<CareerView {...base} ratingHistory={[snapshot("2026-11-16", 40), snapshot("2026-11-23", 45)]} />);
    expect(container.querySelector(".career-lines svg polyline")).not.toBeNull();
  });
});
