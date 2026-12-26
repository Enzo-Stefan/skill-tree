// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "../i18n";
import { LevelTestDialog } from "./LevelTestDialog";

afterEach(cleanup);

const items = [
  { skillName: "Wall pass", target: "20 in 60 s" },
  { skillName: "Sole stops", target: "10 in a row" },
];

function open(props: Partial<Parameters<typeof LevelTestDialog>[0]> = {}) {
  const handlers = { onPass: vi.fn(), onNotYet: vi.fn(), onDismiss: vi.fn() };
  render(<LevelTestDialog nextName="Intermediate 1" items={items} {...handlers} {...props} />);
  return handlers;
}

describe("LevelTestDialog", () => {
  it("names the next level and lists each skill with its target", () => {
    open();
    expect(screen.getByRole("heading", { name: t.levelTest.title("Intermediate 1") })).toBeTruthy();
    expect(screen.getByText(t.levelTest.intro("Intermediate 1"))).toBeTruthy();
    expect(document.querySelectorAll(".test-list li")).toHaveLength(2);
    expect(screen.getByText("20 in 60 s")).toBeTruthy();
  });

  it("leaves the list out when there are no items and accepts custom wording", () => {
    open({ items: [], intro: "Custom intro", notYetLabel: "Back" });
    expect(document.querySelector(".test-list")).toBeNull();
    expect(screen.getByText("Custom intro")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
  });

  it("reports passed, not yet and dismiss separately", () => {
    const { onPass, onNotYet, onDismiss } = open();
    fireEvent.click(screen.getByRole("button", { name: t.levelTest.passed }));
    expect(onPass).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: t.levelTest.notYet }));
    expect(onNotYet).toHaveBeenCalledTimes(1);
    fireEvent.click(document.querySelector(".overlay")!);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onPass).toHaveBeenCalledTimes(1);
  });
});
