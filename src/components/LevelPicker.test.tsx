// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { football } from "../data/football";
import { t } from "../i18n";
import { LevelPicker } from "./LevelPicker";

afterEach(cleanup);

const levels = football.playerLevels!;

function open(props: Partial<Parameters<typeof LevelPicker>[0]> = {}) {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(<LevelPicker levels={levels} currentId={null} onPick={onPick} onClose={onClose} closeLabel="Skip" {...props} />);
  return { onPick, onClose };
}

describe("LevelPicker", () => {
  it("lists every level and picks the one tapped", () => {
    const { onPick } = open();
    expect(screen.getAllByRole("button").length).toBe(levels.length + 1);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${levels[1].name}`) }));
    expect(onPick).toHaveBeenCalledWith(levels[1].id);
  });

  it("focuses the first option and marks the current level", () => {
    open({ currentId: levels[1].id });
    expect(document.activeElement).toBe(screen.getAllByRole("button")[0]);
    expect(document.querySelectorAll(".level-option.current")).toHaveLength(1);
  });

  it("disables levels that cannot be picked yet and says why", () => {
    const { onPick } = open({ canPick: (id) => id === levels[0].id });
    const locked = screen.getByRole("button", { name: new RegExp(`^${levels[1].name}`) }) as HTMLButtonElement;
    expect(locked.disabled).toBe(true);
    expect(locked.textContent).toContain(t.levelPicker.lockedHint);
    fireEvent.click(locked);
    expect(onPick).not.toHaveBeenCalled();
  });

  it("closes on Escape, on the close button and on the backdrop, but not on a tap inside", () => {
    const { onClose } = open();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    fireEvent.click(document.querySelector(".overlay")!);
    expect(onClose).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("keeps Tab inside the dialog", () => {
    open();
    const buttons = screen.getAllByRole("button");
    buttons[buttons.length - 1].focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  });
});
