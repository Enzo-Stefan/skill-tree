// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useOwnAchievements } from "../lib/useOwnAchievements";
import { OwnAchievements } from "./OwnAchievements";

function Harness() {
  return <OwnAchievements own={useOwnAchievements("football", null, "off")} />;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("OwnAchievements", () => {
  it("shows a saved entry that has no description", () => {
    localStorage.setItem("skill-tree:football:own", JSON.stringify({ owner: null, items: [{ id: "entry-0001", title: "Old cup", description: "", createdAt: "2026-12-01T10:00:00.000Z", deleted: false }] }));
    render(<Harness />);
    expect(screen.getByText("Old cup")).toBeTruthy();
  });

  it("limits both fields by characters, so an emoji counts once", () => {
    render(<Harness />);
    for (const [name, max] of [[/^Title/, 60], [/^Description/, 200]] as const) {
      const field = screen.getByRole<HTMLInputElement>("textbox", { name });
      fireEvent.change(field, { target: { value: "\u{1F3C6}".repeat(max + 5) } });
      expect(field.value).toBe("\u{1F3C6}".repeat(max));
      fireEvent.change(field, { target: { value: `a${field.value}` } });
      expect(field.value).toBe("\u{1F3C6}".repeat(max));
      expect(field.hasAttribute("maxlength")).toBe(false);
    }
    expect(screen.getByText(/60.*60/)).toBeTruthy();
    expect(screen.getByText(/200.*200/)).toBeTruthy();
  });

  it("asks for a title and a description, adds an entry and deletes it after a second tap", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getAllByRole("alert").map((a) => a.textContent)).toEqual(["Write a title first.", "Write a description first."]);
    fireEvent.change(screen.getByRole("textbox", { name: /^Title/ }), { target: { value: "School cup" } });
    fireEvent.change(screen.getByRole("textbox", { name: /^Description/ }), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getByRole("alert").textContent).toBe("Write a description first.");
    expect(screen.queryByText("School cup")).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: /^Description/ }), { target: { value: "Won the final" } });
    fireEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getByText("School cup")).toBeTruthy();
    expect(screen.getByText("50 XP")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete School cup" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deleting School cup" }));
    expect(screen.queryByText("School cup")).toBeNull();
  });
});
