// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Tutorial } from "./Tutorial";
import { t } from "../i18n";

afterEach(cleanup);

describe("Tutorial", () => {
  it("steps through every screen and finishes with Start", () => {
    const done = vi.fn();
    render(<Tutorial onDone={done} />);
    const steps = t.tutorial.steps;
    for (let i = 0; i < steps.length - 1; i++) {
      expect(screen.getByRole("heading", { name: steps[i].title })).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: t.tutorial.next }));
    }
    expect(screen.getByRole("heading", { name: steps[steps.length - 1].title })).toBeTruthy();
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: t.tutorial.start }));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("can go back and be skipped at any step", () => {
    const done = vi.fn();
    render(<Tutorial onDone={done} />);
    expect(screen.queryByRole("button", { name: t.tutorial.back })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.tutorial.next }));
    fireEvent.click(screen.getByRole("button", { name: t.tutorial.back }));
    expect(screen.getByRole("heading", { name: t.tutorial.steps[0].title })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.tutorial.skip }));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape", () => {
    const done = vi.fn();
    render(<Tutorial onDone={done} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(done).toHaveBeenCalled();
  });
});
