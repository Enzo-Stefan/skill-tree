// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "../i18n";
import { SignInDialog } from "./SignInDialog";

afterEach(cleanup);

describe("SignInDialog", () => {
  it("uses the sign-in wording by default and Not now closes it", () => {
    const onClose = vi.fn();
    render(<SignInDialog onGoogle={async () => null} onClose={onClose} />);
    expect(screen.getByRole("heading", { name: t.signIn.title })).toBeTruthy();
    expect(screen.queryByText(t.signIn.skipWarning)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.signIn.notNow }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("uses the welcome wording with a skip warning, and Skip calls onSkip, not onClose", () => {
    const onClose = vi.fn();
    const onSkip = vi.fn();
    render(<SignInDialog welcome onGoogle={async () => null} onClose={onClose} onSkip={onSkip} />);
    expect(screen.getByRole("heading", { name: t.signIn.welcomeTitle })).toBeTruthy();
    expect(screen.getByText(t.signIn.skipWarning)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.signIn.skip }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("disables the Google button while opening and shows an error if it fails", async () => {
    let finish: (message: string | null) => void = () => {};
    const onGoogle = vi.fn(() => new Promise<string | null>((resolve) => (finish = resolve)));
    render(<SignInDialog onGoogle={onGoogle} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: t.signIn.google }));
    const busy = screen.getByRole("button", { name: t.signIn.opening }) as HTMLButtonElement;
    expect(busy.disabled).toBe(true);
    await act(async () => finish("Sign-in failed"));
    expect(screen.getByRole("alert").textContent).toBe("Sign-in failed");
    expect((screen.getByRole("button", { name: t.signIn.google }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("stays busy after a successful start, since the page leaves for Google", async () => {
    render(<SignInDialog onGoogle={async () => null} onClose={() => {}} />);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: t.signIn.google })));
    expect(screen.getByRole("button", { name: t.signIn.opening })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
