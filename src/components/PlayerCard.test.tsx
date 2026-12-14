// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Tree } from "../types";
import { PlayerCard } from "./PlayerCard";
import { chartRange, historyPoints } from "./playerCardChart";
import type { RatingSnapshot } from "../lib/ratingHistory";

const tree = { branches: [{ id: "bc", name: "Ball Control", color: "#e07a1f" }, { id: "ps", name: "Passing", color: "#3a7bd5" }] } as unknown as Tree;
const fourBranchTree = {
  branches: [
    { id: "bc", name: "Ball Control", color: "#e07a1f" },
    { id: "ps", name: "Passing", color: "#3a7bd5" },
    { id: "sh", name: "Shooting", color: "#c94b4b" },
    { id: "de", name: "Defending", color: "#4b9c5a" },
  ],
} as unknown as Tree;
const snap = (week: string, overall: number): RatingSnapshot => ({ week, ratings: { bc: overall }, overall, at: "2026-11-25T10:00:00Z" });
const WEEKS = ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"];
const climb = WEEKS.map((week, i) => snap(week, [2, 3, 4, 4, 5][i]));

afterEach(cleanup);

describe("PlayerCard", () => {
  it("shows the prompt when hasProgress is false, even if the ratings are not zero", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={{ branches: { bc: 40, ps: 0 }, overall: 20 }} history={[]} hasProgress={false} />);
    expect(screen.getByText(/Pass your first skill/)).toBeTruthy();
    expect(screen.queryByText("Ball Control")).toBeNull();
    expect(container.querySelector(".player-overall")).toBeNull();
  });

  it("shows the card when hasProgress is true, even if the overall is zero", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={{ branches: { bc: 0, ps: 0 }, overall: 0 }} history={[]} hasProgress />);
    expect(screen.queryByText(/Pass your first skill/)).toBeNull();
    expect(container.querySelectorAll(".player-ratings li")).toHaveLength(2);
  });

  it("shows the overall and each branch rating, with the scale as visually hidden text", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={{ branches: { bc: 62, ps: 30 }, overall: 46 }} history={[snap("2026-11-16", 20)]} hasProgress />);
    expect(container.querySelector(".player-overall")?.textContent).toBe("46 out of 99Overall");
    const values = [...container.querySelectorAll(".player-ratings li strong")].map((s) => s.textContent);
    expect(values).toEqual(["62 out of 99", "30 out of 99"]);
    expect(container.querySelectorAll(".player-ratings .sr-only")).toHaveLength(2);
  });

  it("lists every branch of a four-branch tree in order", () => {
    const { container } = render(
      <PlayerCard tree={fourBranchTree} ratings={{ branches: { bc: 62, ps: 30, sh: 10, de: 0 }, overall: 26 }} history={[]} hasProgress />,
    );
    const rows = [...container.querySelectorAll(".player-ratings li")];
    expect(rows.map((r) => r.querySelector(".player-ratings-name")?.textContent)).toEqual(["Ball Control", "Passing", "Shooting", "Defending"]);
    expect(rows.map((r) => r.querySelector("strong")?.textContent)).toEqual(["62 out of 99", "30 out of 99", "10 out of 99", "0 out of 99"]);
  });

  it("draws the history only from two weeks on", () => {
    const r = { branches: { bc: 62, ps: 30 }, overall: 46 };
    const { container, rerender } = render(<PlayerCard tree={tree} ratings={r} history={[snap("2026-11-16", 20)]} hasProgress />);
    expect(container.querySelector("svg")).toBeNull();
    rerender(<PlayerCard tree={tree} ratings={r} history={[snap("2026-11-16", 20), snap("2026-11-23", 46)]} hasProgress />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("gives the chart a text alternative with the first and latest value and the number of weeks", () => {
    render(<PlayerCard tree={tree} ratings={{ branches: { bc: 62, ps: 30 }, overall: 46 }} history={climb} hasProgress />);
    expect(screen.getByRole("img", { name: "Overall rating went from 2 to 5, 5 weeks tracked" })).toBeTruthy();
  });

  it("shows the first and latest value beside the line", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={{ branches: { bc: 62, ps: 30 }, overall: 46 }} history={climb} hasProgress />);
    const values = [...container.querySelectorAll(".player-history-value")].map((v) => v.textContent);
    expect(values).toEqual(["2", "5"]);
  });

  it("lists each week and its overall in visually hidden text", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={{ branches: { bc: 62, ps: 30 }, overall: 46 }} history={climb} hasProgress />);
    const items = [...container.querySelectorAll(".player-history .sr-only li")].map((li) => li.textContent);
    expect(items).toEqual(["Week of 2026-11-02: overall 2", "Week of 2026-11-09: overall 3", "Week of 2026-11-16: overall 4", "Week of 2026-11-23: overall 4", "Week of 2026-11-30: overall 5"]);
  });

  it("draws a twenty-week history as one point per week", () => {
    const long = Array.from({ length: 20 }, (_, i) => snap(`2026-${String(1 + Math.floor(i / 4)).padStart(2, "0")}-${String(1 + (i % 4) * 7).padStart(2, "0")}`, i * 5));
    const { container } = render(<PlayerCard tree={tree} ratings={{ branches: { bc: 95, ps: 30 }, overall: 60 }} history={long} hasProgress />);
    expect(screen.getByRole("img", { name: "Overall rating went from 0 to 95, 20 weeks tracked" })).toBeTruthy();
    const points = container.querySelector("polyline")?.getAttribute("points")?.split(" ") ?? [];
    expect(points).toHaveLength(20);
    expect(container.querySelectorAll(".player-history .sr-only li")).toHaveLength(20);
    expect(container.querySelector(".card-aside")?.textContent).toBe("20 weeks tracked");
  });
});

describe("PlayerCard pickers", () => {
  const r = { branches: { bc: 0, ps: 0 }, overall: 0 };

  it("shows the pickers even before the first skill, with the chosen ones marked", () => {
    render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: "MID", foot: null }} onCardChange={() => undefined} hasProgress={false} />);
    expect(screen.getByRole("radio", { name: new RegExp(`\\(MID\\)$`) }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: new RegExp(`\\(GK\\)$`) }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("radio", { name: "Left" }).getAttribute("aria-checked")).toBe("false");
  });

  it("picks a value, and pressing the chosen one again keeps it", () => {
    const onChange = vi.fn();
    render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: null, foot: "left" }} onCardChange={onChange} hasProgress />);
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(`\\(CDM\\)$`) }));
    expect(onChange).toHaveBeenLastCalledWith({ position: "CDM", foot: "left" });
    fireEvent.click(screen.getByRole("radio", { name: "Left" }));
    expect(onChange).toHaveBeenLastCalledWith({ position: null, foot: "left" });
  });

  it("names each radiogroup from its visible label, not a second aria-label", () => {
    render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: null, foot: null }} onCardChange={() => undefined} hasProgress />);
    const groups = screen.getAllByRole("radiogroup");
    expect(groups.map((g) => g.getAttribute("aria-label"))).toEqual([null, null]);
    expect(screen.getByRole("radiogroup", { name: "Position" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Preferred foot" })).toBeTruthy();
  });

  it("shows a Clear button of at least 44px only when a value is set, and it clears just that picker", () => {
    const onChange = vi.fn();
    const { rerender } = render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: null, foot: null }} onCardChange={onChange} hasProgress />);
    expect(screen.queryByRole("button", { name: /Clear/ })).toBeNull();
    rerender(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: "FWD", foot: "left" }} onCardChange={onChange} hasProgress />);
    const clear = screen.getByRole("button", { name: "Clear Position" });
    expect(clear.className).toContain("player-pick-clear");
    fireEvent.click(clear);
    expect(onChange).toHaveBeenLastCalledWith({ position: null, foot: "left" });
    fireEvent.click(screen.getByRole("button", { name: "Clear Preferred foot" }));
    expect(onChange).toHaveBeenLastCalledWith({ position: "FWD", foot: null });
  });

  it("makes only the chosen button (or the first) a tab stop", () => {
    const { rerender } = render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: null, foot: null }} onCardChange={() => undefined} hasProgress />);
    expect(screen.getByRole("radio", { name: new RegExp(`\\(GK\\)$`) }).tabIndex).toBe(0);
    expect(screen.getByRole("radio", { name: new RegExp(`\\(RB\\)$`) }).tabIndex).toBe(-1);
    rerender(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: "MID", foot: null }} onCardChange={() => undefined} hasProgress />);
    expect(screen.getByRole("radio", { name: new RegExp(`\\(GK\\)$`) }).tabIndex).toBe(-1);
    expect(screen.getByRole("radio", { name: new RegExp(`\\(MID\\)$`) }).tabIndex).toBe(0);
  });

  it("moves and chooses with the arrow keys, wrapping around, and ignores Backspace and Delete", () => {
    const onChange = vi.fn();
    render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: "FWD", foot: "left" }} onCardChange={onChange} hasProgress />);
    fireEvent.keyDown(screen.getByRole("radio", { name: new RegExp(`\\(FWD\\)$`) }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith({ position: "GK", foot: "left" });
    fireEvent.keyDown(screen.getByRole("radio", { name: new RegExp(`\\(FWD\\)$`) }), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith({ position: "ST", foot: "left" });
    onChange.mockClear();
    fireEvent.keyDown(screen.getByRole("radio", { name: "Left" }), { key: "Backspace" });
    fireEvent.keyDown(screen.getByRole("radio", { name: new RegExp(`\\(FWD\\)$`) }), { key: "Delete" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("offers the full set, and keeps a position saved before it selected and reachable", () => {
    const { rerender } = render(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: null, foot: null }} onCardChange={() => undefined} hasProgress />);
    const names = () => within(screen.getByRole("radiogroup", { name: "Position" })).getAllByRole("radio").map((b) => b.textContent);
    const all = ["GK", "RB", "LB", "CB", "RWB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "CF", "ST"];
    expect(names()).toEqual(all);
    rerender(<PlayerCard tree={tree} ratings={r} history={[]} card={{ position: "DEF", foot: null }} onCardChange={() => undefined} hasProgress />);
    expect(names()).toEqual(["DEF", ...all]);
    const old = screen.getByRole("radio", { name: new RegExp(`\\(DEF\\)$`) });
    expect(old.getAttribute("aria-checked")).toBe("true");
    expect(old.tabIndex).toBe(0);
  });

  it("hides the pickers when no card is given", () => {
    render(<PlayerCard tree={tree} ratings={r} history={[]} hasProgress />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("historyPoints", () => {
  it("is empty below two weeks", () => {
    expect(historyPoints([snap("2026-11-16", 5)])).toBe("");
  });

  it("puts a 0 to 99 history at the very bottom and very top of the chart", () => {
    expect(historyPoints([snap("2026-11-16", 0), snap("2026-11-23", 99)])).toBe("0,74 280,6");
  });

  it("zooms in so a small change is visible, not squeezed flat near the bottom", () => {
    const ys = historyPoints(climb)
      .split(" ")
      .map((p) => Number(p.split(",")[1]));
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(20);
  });

  it("keeps a flat history in the middle of the chart", () => {
    expect(historyPoints([snap("2026-11-16", 46), snap("2026-11-23", 46)])).toBe("0,40 280,40");
  });
});

describe("chartRange", () => {
  it("never goes outside 0 to 99 and keeps at least eight points of range", () => {
    expect(chartRange([snap("2026-11-16", 0), snap("2026-11-23", 99)])).toEqual({ low: 0, high: 99 });
    expect(chartRange([snap("2026-11-16", 99), snap("2026-11-23", 99)])).toEqual({ low: 91, high: 99 });
    expect(chartRange([snap("2026-11-16", 46), snap("2026-11-23", 46)])).toEqual({ low: 42, high: 50 });
  });
});

describe("PlayerCard share button", () => {
  const ratings = { overall: 50, branches: { bc: 50, ps: 50 } };
  const base = { tree, ratings, history: climb, hasProgress: true };

  it("shows a share button that calls onShareCard", () => {
    const onShareCard = vi.fn();
    render(<PlayerCard {...base} onShareCard={onShareCard} />);
    fireEvent.click(screen.getByRole("button", { name: "Share my card" }));
    expect(onShareCard).toHaveBeenCalledTimes(1);
  });

  it("has no share button without a handler, or before the first skill", () => {
    const { unmount } = render(<PlayerCard {...base} />);
    expect(screen.queryByRole("button", { name: "Share my card" })).toBeNull();
    unmount();
    render(<PlayerCard {...base} hasProgress={false} onShareCard={() => {}} />);
    expect(screen.queryByRole("button", { name: "Share my card" })).toBeNull();
  });

  it("makes the share button a 44px target in the stylesheet", () => {
    render(<PlayerCard {...base} onShareCard={() => {}} />);
    const button = screen.getByRole("button", { name: "Share my card" });
    expect(button.classList.contains("player-share")).toBe(true);
    const css = readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.player-share[^{]*\{\s*min-height:\s*44px/);
  });
});
