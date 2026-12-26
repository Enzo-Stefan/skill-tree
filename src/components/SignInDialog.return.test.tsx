// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SignInDialog } from "./SignInDialog";
import { t } from "../i18n";

afterEach(cleanup);

function pageShow(persisted: boolean) {
  const event = new Event("pageshow");
  Object.defineProperty(event, "persisted", { value: persisted });
  fireEvent(window, event);
}

describe("SignInDialog", () => {
  it("can be used again after coming back from Google with the back button", () => {
    render(<SignInDialog onGoogle={vi.fn(() => new Promise<string | null>(() => {}))} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: t.signIn.google }));
    const opening = screen.getByRole("button", { name: t.signIn.opening }) as HTMLButtonElement;
    expect(opening.disabled).toBe(true);

    pageShow(false);
    expect(opening.disabled).toBe(true);
    pageShow(true);
    expect((screen.getByRole("button", { name: t.signIn.google }) as HTMLButtonElement).disabled).toBe(false);
  });
});
