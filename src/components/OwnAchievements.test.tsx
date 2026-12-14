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
  it("asks for a title, adds an entry and deletes it after a second tap", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getByRole("alert").textContent).toBe("Write a title first.");
    fireEvent.change(screen.getByRole("textbox", { name: /^Title/ }), { target: { value: "School cup" } });
    fireEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getByText("School cup")).toBeTruthy();
    expect(screen.getByText("50 XP")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete School cup" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deleting School cup" }));
    expect(screen.queryByText("School cup")).toBeNull();
  });
});
