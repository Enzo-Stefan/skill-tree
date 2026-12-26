// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { WeekDots } from "./WeekDots";

afterEach(cleanup);

describe("WeekDots", () => {
  it("shows the seven days of the week that holds today, Monday first", () => {
    const { container } = render(<WeekDots days={[]} today="2026-12-16" />);
    const items = [...container.querySelectorAll("li")];
    expect(items).toHaveLength(7);
    expect(items.map((li) => li.querySelector(".sr-only")!.textContent!.toLowerCase())[0]).toContain("monday");
    expect(items.filter((li) => li.classList.contains("today"))).toHaveLength(1);
    expect(items[2].classList.contains("today")).toBe(true);
  });

  it("checks the days trained in that week and ignores days outside it", () => {
    const { container } = render(<WeekDots days={["2026-12-14", "2026-12-16", "2026-12-07"]} today="2026-12-16" />);
    const items = [...container.querySelectorAll("li")];
    expect(items.map((li) => li.classList.contains("trained"))).toEqual([true, false, true, false, false, false, false]);
    expect(items[0].querySelector("svg")).not.toBeNull();
    expect(items[1].querySelector("svg")).toBeNull();
  });
});
