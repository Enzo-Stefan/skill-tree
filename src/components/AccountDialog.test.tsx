// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { t } from "../i18n";
import { AccountDialog } from "./AccountDialog";

afterEach(cleanup);

const account = { id: "u1", name: "Player One", email: "p@example.com", avatarUrl: null };

describe("AccountDialog", () => {
  it("shows who is signed in, preferring the email", () => {
    render(<AccountDialog account={account} onDelete={async () => null} onClose={() => {}} />);
    expect(screen.getByText(account.email)).toBeTruthy();
    cleanup();
    render(<AccountDialog account={{ ...account, email: null }} onDelete={async () => null} onClose={() => {}} />);
    expect(screen.getByText(account.name)).toBeTruthy();
  });

  it("asks for confirmation before deleting, and Cancel goes back without deleting", () => {
    const onDelete = vi.fn(async () => null);
    render(<AccountDialog account={account} onDelete={onDelete} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: t.accountDialog.delete }));
    expect(screen.getByRole("heading", { name: t.accountDialog.confirmTitle })).toBeTruthy();
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: t.accountDialog.cancel }));
    expect(screen.getByRole("heading", { name: t.accountDialog.title })).toBeTruthy();
  });

  it("deletes once confirmed, and shows the error if it fails", async () => {
    const onDelete = vi.fn(async () => "Could not delete");
    render(<AccountDialog account={account} onDelete={onDelete} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: t.accountDialog.delete }));
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: t.accountDialog.deleteForGood })));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert").textContent).toBe("Could not delete");
    expect((screen.getByRole("button", { name: t.accountDialog.deleteForGood }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("cannot be dismissed from the backdrop while a delete is running", async () => {
    let finish: (message: string | null) => void = () => {};
    const onClose = vi.fn();
    render(<AccountDialog account={account} onDelete={() => new Promise<string | null>((r) => (finish = r))} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: t.accountDialog.delete }));
    fireEvent.click(screen.getByRole("button", { name: t.accountDialog.deleteForGood }));
    fireEvent.click(document.querySelector(".overlay")!);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => finish("x"));
    fireEvent.click(document.querySelector(".overlay")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
