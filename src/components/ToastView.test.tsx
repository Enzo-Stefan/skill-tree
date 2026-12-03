// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { TOAST_ACTION_MS, TOAST_EXIT_MS, TOAST_MS, TOAST_RESUME_MS, type Toast } from "./toast";
import { ToastView } from "./ToastView";
import { t } from "../i18n";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const run = vi.fn();
const passed: Toast = { id: 1, text: "Passed", action: { label: "Undo", run } };

function Host({ first }: { first: Toast }) {
  const [toast, setToast] = useState<Toast | null>(first);
  return (
    <>
      <button type="button" onClick={() => setToast({ id: 2, text: "Next" })}>
        other
      </button>
      <ToastView toast={toast} onGone={() => setToast(null)} />
    </>
  );
}

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const message = () => screen.getByRole("status").textContent;
const card = () => document.querySelector(".toast-card")!;
const undo = () => screen.getByRole("button", { name: "Undo" });
const close = () => screen.getByRole("button", { name: t.app.dismissToast });
// jsdom has no PointerEvent, so pointerType has to be put on the event by hand.
function pointer(type: "pointerover" | "pointerout" | "pointerdown" | "pointerup", pointerType: string, target: Element) {
  const event = new MouseEvent(type, { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(target, event);
}

describe("ToastView", () => {
  it("leaves by itself, playing the exit first", () => {
    render(<Host first={passed} />);
    wait(TOAST_ACTION_MS - 1);
    expect(card().classList.contains("leaving")).toBe(false);
    wait(1);
    expect(card().classList.contains("leaving")).toBe(true);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(document.querySelector(".toast-timer")).toBeNull();
    wait(TOAST_EXIT_MS);
    expect(message()).toBe("");
  });

  it("gives a message without an action less time", () => {
    render(<Host first={{ id: 1, text: "Copied" }} />);
    wait(TOAST_MS + TOAST_EXIT_MS);
    wait(TOAST_EXIT_MS);
    expect(message()).toBe("");
  });

  it.each([
    ["hover", () => pointer("pointerover", "mouse", card()), () => pointer("pointerout", "mouse", card())],
    ["touch", () => pointer("pointerdown", "touch", card()), () => pointer("pointerup", "touch", document.body)],
    ["focus", () => act(() => undo().focus()), () => act(() => undo().blur())],
  ])("pauses on %s and then runs only the time that was left", (_, start, stop) => {
    render(<Host first={passed} />);
    wait(4000);
    start();
    wait(60_000);
    expect(card().classList.contains("paused")).toBe(true);
    expect(message()).toBe("Passed");
    stop();
    wait(TOAST_ACTION_MS - 4000 - 1);
    expect(card().classList.contains("leaving")).toBe(false);
    wait(1);
    expect(card().classList.contains("leaving")).toBe(true);
  });

  it("always leaves time to reach Undo after a late pause", () => {
    render(<Host first={passed} />);
    wait(TOAST_ACTION_MS - 100);
    pointer("pointerdown", "touch", card());
    pointer("pointerup", "touch", card());
    wait(TOAST_RESUME_MS - 1);
    expect(card().classList.contains("leaving")).toBe(false);
    wait(1);
    expect(card().classList.contains("leaving")).toBe(true);
  });

  it("does not stay paused when the focused button is replaced by a new message", () => {
    render(<Host first={passed} />);
    act(() => undo().focus());
    fireEvent.click(screen.getByText("other"));
    expect(message()).toBe("Next");
    wait(TOAST_MS);
    wait(TOAST_EXIT_MS);
    expect(message()).toBe("");
  });

  it("closes on the close button and hands focus back", () => {
    render(<Host first={passed} />);
    const before = screen.getByText("other");
    act(() => before.focus());
    act(() => close().focus());
    fireEvent.click(close());
    expect(document.activeElement).toBe(before);
    wait(TOAST_EXIT_MS);
    expect(message()).toBe("");
    expect(run).not.toHaveBeenCalled();
  });

  it("runs the action once and keeps only the text in the one live region", () => {
    run.mockClear();
    render(<Host first={passed} />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(message()).toBe("Passed");
    fireEvent.click(undo());
    expect(run).toHaveBeenCalledTimes(1);
    expect(message()).toBe("");
  });
});
