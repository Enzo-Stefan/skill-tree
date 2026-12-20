// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PRACTICE_DAYS_PER_WEEK } from "../lib/streak";
import { t } from "../i18n";
import { PracticeBar, TrainedButton } from "./PracticeBar";

afterEach(cleanup);

describe("PracticeBar", () => {
  it("shows the week's training days against the goal and the streak in weeks", () => {
    render(<PracticeBar daysThisWeek={2} days={["2026-12-14", "2026-12-15"]} today="2026-12-16" streak={3} />);
    const bar = screen.getByRole("region", { name: t.practice.label });
    expect(bar.textContent).toContain(t.practice.days(2, PRACTICE_DAYS_PER_WEEK));
    expect(bar.textContent).toContain(t.practice.weeks(3));
    expect(bar.querySelectorAll(".week-dots li")).toHaveLength(7);
  });

  it("uses the singular for a one-week streak", () => {
    render(<PracticeBar daysThisWeek={0} days={[]} today="2026-12-16" streak={1} />);
    expect(screen.getByText(t.practice.weeks(1))).toBeTruthy();
  });
});

describe("TrainedButton", () => {
  it("offers to log today, and to undo once logged, and reports the tap", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<TrainedButton trainedToday={false} onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: t.practice.train });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<TrainedButton trainedToday onToggle={onToggle} />);
    expect(screen.getByRole("button", { name: t.practice.trained }).getAttribute("aria-pressed")).toBe("true");
  });
});
