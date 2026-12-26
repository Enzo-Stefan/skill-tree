// @vitest-environment jsdom
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useModalFocus } from "./useModalFocus";

afterEach(cleanup);

function Dialog({ onClose, restore }: { onClose: () => void; restore?: { current: boolean } }) {
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref, onClose, restore);
  return (
    <div ref={ref}>
      <button>first</button>
      <button disabled>skipped</button>
      <button>last</button>
    </div>
  );
}

function Page({ open, onClose, restore }: { open: boolean; onClose: () => void; restore?: { current: boolean } }) {
  return (
    <>
      <button>opener</button>
      {open && <Dialog onClose={onClose} restore={restore} />}
    </>
  );
}

describe("useModalFocus", () => {
  it("focuses the first button on open and gives focus back to the opener on close", () => {
    const { rerender } = render(<Page open={false} onClose={() => {}} />);
    screen.getByText("opener").focus();
    rerender(<Page open onClose={() => {}} />);
    expect(document.activeElement).toBe(screen.getByText("first"));
    rerender(<Page open={false} onClose={() => {}} />);
    expect(document.activeElement).toBe(screen.getByText("opener"));
  });

  it("does not restore focus when restore is false", () => {
    const restore = { current: false };
    const { rerender } = render(<Page open={false} onClose={() => {}} restore={restore} />);
    screen.getByText("opener").focus();
    rerender(<Page open onClose={() => {}} restore={restore} />);
    rerender(<Page open={false} onClose={() => {}} restore={restore} />);
    expect(document.activeElement).not.toBe(screen.getByText("opener"));
  });

  it("closes on Escape using the latest handler", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Page open onClose={first} />);
    rerender(<Page open onClose={second} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it("wraps Tab from the last control to the first, and Shift+Tab the other way, skipping disabled ones", () => {
    render(<Page open onClose={() => {}} />);
    screen.getByText("last").focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByText("first"));
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByText("last"));
  });

  it("pulls focus back into the dialog when it has escaped", () => {
    render(<Page open onClose={() => {}} />);
    screen.getByText("opener").focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByText("first"));
  });
});
