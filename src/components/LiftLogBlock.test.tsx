// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { formatKg, type LiftEntry } from "../lib/lifts";
import { language, t } from "../i18n";
import type { LiftLog } from "./useLiftLog";
import { LiftLogBlock } from "./LiftLogBlock";

afterEach(cleanup);

function lifts(log: LiftEntry[] = [], over: Partial<LiftLog> = {}): LiftLog {
  return {
    log,
    add: vi.fn((skillId: string, kg: number) => ({ entry: { skillId, date: "2026-12-16", kg }, best: true })),
    remove: vi.fn(),
    clear: vi.fn(),
    replace: vi.fn(),
    ...over,
  };
}

const log = (kg: number, date: string): LiftEntry => ({ skillId: "sq", date, kg });
const input = () => screen.getByLabelText(t.lifts.inputLabel) as HTMLInputElement;

describe("LiftLogBlock", () => {
  it("explains the block when nothing is logged and shows no history", () => {
    render(<LiftLogBlock skillId="sq" lifts={lifts()} />);
    expect(screen.getByText(t.lifts.empty)).toBeTruthy();
    expect(screen.queryByRole("list", { name: t.lifts.recent })).toBeNull();
  });

  it("shows the personal best and the newest five lifts first", () => {
    const entries = [60, 62.5, 65, 70, 67.5, 72.5, 61].map((kg, i) => log(kg, `2026-12-0${i + 1}`));
    render(<LiftLogBlock skillId="sq" lifts={lifts(entries)} />);
    expect(screen.getByText(formatKg(72.5, language), { selector: "strong" })).toBeTruthy();
    const rows = screen.getByRole("list", { name: t.lifts.recent }).querySelectorAll("li");
    expect(rows).toHaveLength(5);
    expect(rows[0].querySelector(".lift-kg")!.textContent).toBe(formatKg(61, language));
  });

  it("logs a weight, announces a new best and clears the field", () => {
    const l = lifts();
    render(<LiftLogBlock skillId="sq" lifts={l} />);
    fireEvent.change(input(), { target: { value: "62,5" } });
    fireEvent.click(screen.getByRole("button", { name: t.lifts.log }));
    expect(l.add).toHaveBeenCalledWith("sq", 62.5);
    expect(screen.getByRole("status").textContent).toContain(t.lifts.newBest(formatKg(62.5, language)));
    expect(input().value).toBe("");
  });

  it("says Logged, not new best, for an ordinary lift", () => {
    const l = lifts([], { add: vi.fn((skillId: string, kg: number) => ({ entry: { skillId, date: "2026-12-16", kg }, best: false })) });
    render(<LiftLogBlock skillId="sq" lifts={l} />);
    fireEvent.change(input(), { target: { value: "40" } });
    fireEvent.click(screen.getByRole("button", { name: t.lifts.log }));
    expect(screen.getByRole("status").textContent).toContain(t.lifts.logged(formatKg(40, language)));
  });

  it("rejects an invalid weight with an error that clears when typing again", () => {
    const l = lifts();
    render(<LiftLogBlock skillId="sq" lifts={l} />);
    fireEvent.change(input(), { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: t.lifts.log }));
    expect(screen.getByRole("alert").textContent).toBe(t.lifts.invalid);
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(l.add).not.toHaveBeenCalled();
    fireEvent.change(input(), { target: { value: "6" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("undoes the lift just logged", () => {
    const l = lifts();
    render(<LiftLogBlock skillId="sq" lifts={l} />);
    fireEvent.change(input(), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: t.lifts.log }));
    fireEvent.click(screen.getByRole("button", { name: t.lifts.undo }));
    expect(l.remove).toHaveBeenCalledWith({ skillId: "sq", date: "2026-12-16", kg: 50 });
    expect(screen.queryByRole("status")).toBeNull();
  });
});
