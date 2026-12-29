// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { fetchCard, saveCard, type CardStamps, type PlayerCard, type StampedCard } from "./ratingHistory";
import { useCard } from "./useCard";

vi.mock("../auth/client", () => ({ loadSupabase: vi.fn(async () => ({})) }));
vi.mock("./ratingHistory", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./ratingHistory")>()),
  fetchCard: vi.fn(),
  saveCard: vi.fn(),
}));

const acct = (card: PlayerCard, at: CardStamps = { position: null, foot: null }): StampedCard => ({ ...card, at });
/** A save with nothing newer in the account writes what it was given. */
const written = async (_c: unknown, _u: unknown, card: PlayerCard, at?: CardStamps) => acct(card, at);

beforeEach(() => {
  localStorage.clear();
  vi.mocked(fetchCard).mockReset().mockResolvedValue(acct({ position: null, foot: null }));
  vi.mocked(saveCard).mockReset().mockImplementation(written);
});
afterEach(cleanup);

describe("useCard", () => {
  it("keeps the choice in this browser when signed out, and calls nothing", () => {
    const { result } = renderHook(() => useCard(null, "off"));
    act(() => result.current.setCard({ position: "MID", foot: "left" }));
    expect(result.current.card).toEqual({ position: "MID", foot: "left" });
    expect(JSON.parse(localStorage.getItem("skill-tree:card")!)).toEqual(expect.objectContaining({ position: "MID", foot: "left", userId: null }));
    expect(fetchCard).not.toHaveBeenCalled();
    expect(saveCard).not.toHaveBeenCalled();
  });

  it("waits for the account's progress before touching the account", () => {
    renderHook(() => useCard("u1", "loading"));
    expect(fetchCard).not.toHaveBeenCalled();
  });

  it("merges with the account once ready (account wins) and saves the result", async () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "FWD", foot: "both" }));
    vi.mocked(fetchCard).mockResolvedValue(acct({ position: "GK", foot: null }));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.card).toEqual({ position: "GK", foot: "both" }));
    expect(saveCard).toHaveBeenCalledWith(expect.anything(), "u1", { position: "GK", foot: "both" }, expect.anything(), { position: false, foot: false });
    expect(JSON.parse(localStorage.getItem("skill-tree:card")!)).toEqual(expect.objectContaining({ position: "GK", foot: "both", userId: "u1" }));
  });

  it("does not give account B the card account A left in this browser", async () => {
    const a = renderHook(() => useCard("uA", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalledTimes(1));
    act(() => a.result.current.setCard({ position: "FWD", foot: "left" }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    a.unmount();
    vi.mocked(saveCard).mockClear();
    vi.mocked(fetchCard).mockResolvedValue(acct({ position: "GK", foot: null }));
    const b = renderHook(() => useCard("uB", "ready"));
    await waitFor(() => expect(b.result.current.card).toEqual({ position: "GK", foot: null }));
    expect(saveCard).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("skill-tree:card")!)).toEqual(expect.objectContaining({ position: "GK", foot: null, userId: "uB" }));
  });

  it("keeps the user's own card across reloads and sign-ins", async () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "DEF", foot: "right", userId: "u1" }));
    const { result } = renderHook(() => useCard("u1", "ready"));
    expect(result.current.card).toEqual({ position: "DEF", foot: "right" });
    await waitFor(() => expect(saveCard).toHaveBeenCalledWith(expect.anything(), "u1", { position: "DEF", foot: "right" }, expect.anything(), { position: false, foot: false }));
    expect(result.current.card).toEqual({ position: "DEF", foot: "right" });
  });

  it("does not save on sign-in when the account already has the merged card", async () => {
    vi.mocked(fetchCard).mockResolvedValue(acct({ position: "GK", foot: "left" }));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.card).toEqual({ position: "GK", foot: "left" }));
    expect(saveCard).not.toHaveBeenCalled();
  });

  it("keeps a pick made while the first fetch is pending", async () => {
    let release: (c: StampedCard) => void = () => undefined;
    vi.mocked(fetchCard).mockReturnValue(new Promise((r) => (release = r)));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    act(() => result.current.setCard({ position: "MID", foot: null }));
    await act(async () => release(acct({ position: "GK", foot: null })));
    await waitFor(() => expect(saveCard).toHaveBeenCalledWith(expect.anything(), "u1", { position: "MID", foot: null }, expect.anything(), { position: true, foot: false }));
    expect(result.current.card).toEqual({ position: "MID", foot: null });
  });

  it("saves quick changes one after another, in order", async () => {
    const order: string[] = [];
    let first: () => void = () => undefined;
    vi.mocked(saveCard).mockImplementation(async (c, u, card, at) => {
      order.push(`start ${card.position}`);
      if (card.position === "DEF") await new Promise<void>((r) => (first = r));
      order.push(`end ${card.position}`);
      return written(c, u, card, at);
    });
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    act(() => result.current.setCard({ position: "DEF", foot: null }));
    await waitFor(() => expect(order).toEqual(["start DEF"]));
    act(() => result.current.setCard({ position: "FWD", foot: null }));
    await new Promise((r) => setTimeout(r, 20));
    expect(order).toEqual(["start DEF"]);
    first();
    await waitFor(() => expect(order).toEqual(["start DEF", "end DEF", "start FWD", "end FWD"]));
  });

  it("saves a later change to the account", async () => {
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalledTimes(1));
    act(() => result.current.setCard({ position: "DEF", foot: "right" }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    expect(saveCard).toHaveBeenLastCalledWith(expect.anything(), "u1", { position: "DEF", foot: "right" }, expect.anything(), { position: true, foot: true });
  });

  it("keeps the choice in this browser when the account calls fail", async () => {
    vi.mocked(fetchCard).mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    act(() => result.current.setCard({ position: "MID", foot: null }));
    expect(result.current.card).toEqual({ position: "MID", foot: null });
    expect(saveCard).not.toHaveBeenCalled();
  });

  it("syncs again on the next change after the first fetch failed, so the change is saved", async () => {
    vi.mocked(fetchCard).mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(console.warn).toHaveBeenCalled());
    act(() => result.current.setCard({ position: "MID", foot: null }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveCard).mock.calls[0][2]).toEqual({ position: "MID", foot: null });
  });

  it("tells the player once when saving fails, and again only after a save has worked", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const onMessage = vi.fn();
    vi.mocked(saveCard).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useCard("u1", "ready", onMessage));
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    await waitFor(() => expect(result.current.card).toEqual({ position: null, foot: null }));
    act(() => result.current.setCard({ position: "MID", foot: null }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    act(() => result.current.setCard({ position: "DEF", foot: null }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(onMessage).toHaveBeenCalledTimes(1));
    expect(onMessage).toHaveBeenCalledWith("Couldn't save your position and foot to your account. They are still saved on this device.");
    vi.mocked(saveCard).mockImplementationOnce(written);
    act(() => result.current.setCard({ position: "FWD", foot: null }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(3));
    act(() => result.current.setCard({ position: "GK", foot: null }));
    await waitFor(() => expect(onMessage).toHaveBeenCalledTimes(2));
  });

  it("tells the player once when the first fetch fails", async () => {
    vi.mocked(fetchCard).mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const onMessage = vi.fn();
    const { result } = renderHook(() => useCard("u1", "ready", onMessage));
    await waitFor(() => expect(onMessage).toHaveBeenCalledTimes(1));
    act(() => result.current.setCard({ position: "MID", foot: null }));
    await waitFor(() => expect(fetchCard).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(console.warn).toHaveBeenCalledTimes(2));
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  it("keeps a field cleared on this device cleared when another device still holds the old choice", async () => {
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalledTimes(1));
    act(() => result.current.setCard({ position: "DEF", foot: "right" }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    act(() => result.current.setCard({ position: null, foot: "right" }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(2));
    const [, , card, at] = vi.mocked(saveCard).mock.calls[1];
    expect(card).toEqual({ position: null, foot: "right" });
    expect(at?.position).toBeGreaterThan(0);

    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "DEF", foot: "right", userId: "u1", at: { position: 1000, foot: 1000 } }));
    vi.mocked(fetchCard).mockResolvedValue(acct({ position: null, foot: "right" }, { position: 2000, foot: 1000 }));
    vi.mocked(saveCard).mockClear();
    const other = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(other.result.current.card).toEqual({ position: null, foot: "right" }));
    expect(saveCard).not.toHaveBeenCalled();
  });

  it("fetches the account card again when the connection comes back after a failed load", async () => {
    vi.mocked(fetchCard).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(acct({ position: "GK", foot: "left" }));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(console.warn).toHaveBeenCalled());
    act(() => void window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(result.current.card).toEqual({ position: "GK", foot: "left" }));
  });

  it("is pending until the account card has arrived", async () => {
    let release: (c: StampedCard) => void = () => undefined;
    vi.mocked(fetchCard).mockReturnValue(new Promise((r) => (release = r)));
    const { result, rerender } = renderHook(({ status }: { status: "loading" | "ready" }) => useCard("u1", status), { initialProps: { status: "loading" as "loading" | "ready" } });
    expect(result.current.pending).toBe(true);
    rerender({ status: "ready" });
    expect(result.current.pending).toBe(true);
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    await act(async () => release(acct({ position: "GK", foot: "left" })));
    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.card).toEqual({ position: "GK", foot: "left" });
  });

  it("stops being pending when there is no account or it cannot be loaded", async () => {
    vi.mocked(fetchCard).mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(renderHook(() => useCard(null, "off")).result.current.pending).toBe(false);
    expect(renderHook(() => useCard("u1", "error")).result.current.pending).toBe(false);
    const failed = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(failed.result.current.pending).toBe(false));
  });

  it("does not show account A's card after signing out, and gives it back when A returns", async () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "DEF", foot: "right", userId: "uA", at: { position: 1000, foot: 1000 } }));
    const { result, rerender } = renderHook(({ id }: { id: string | null }) => useCard(id, id ? "ready" : "off"), { initialProps: { id: "uA" as string | null } });
    await waitFor(() => expect(saveCard).toHaveBeenCalled());
    rerender({ id: null });
    expect(result.current.card).toEqual({ position: null, foot: null });
    rerender({ id: "uA" });
    expect(result.current.card).toEqual({ position: "DEF", foot: "right" });
  });

  it("does not show or reuse account A's card after switching to B", async () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "DEF", foot: "right", userId: "uA", at: { position: 1000, foot: 1000 } }));
    vi.mocked(fetchCard).mockReturnValue(new Promise(() => undefined));
    const { result, rerender } = renderHook(({ id }) => useCard(id, "ready"), { initialProps: { id: "uA" } });
    rerender({ id: "uB" });
    expect(result.current.card).toEqual({ position: null, foot: null });
    act(() => result.current.setCard({ position: "GK", foot: null }));
    expect(result.current.card).toEqual({ position: "GK", foot: null });
    expect(JSON.parse(localStorage.getItem("skill-tree:card")!)).toEqual(expect.objectContaining({ position: "GK", foot: null, userId: "uB" }));
  });

  it("keeps the stored account card while the sign-in is still being checked, and hides it once signed out", () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "DEF", foot: "right", userId: "uA" }));
    const { result, rerender } = renderHook(({ loading }) => useCard(null, "off", undefined, loading), { initialProps: { loading: true } });
    expect(result.current.card).toEqual({ position: "DEF", foot: "right" });
    rerender({ loading: false });
    expect(result.current.card).toEqual({ position: null, foot: null });
    expect(JSON.parse(localStorage.getItem("skill-tree:card")!)).toEqual(expect.objectContaining({ position: "DEF", userId: "uA" }));
  });

  it("keeps a guest's own card", () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "MID", foot: "left", userId: null }));
    const { result } = renderHook(() => useCard(null, "off"));
    expect(result.current.card).toEqual({ position: "MID", foot: "left" });
  });

  it("retries an unsaved change when the connection comes back", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.pending).toBe(false));
    vi.mocked(saveCard).mockRejectedValueOnce(new Error("offline"));
    act(() => result.current.setCard({ position: "MID", foot: null }));
    await waitFor(() => expect(console.warn).toHaveBeenCalled());
    act(() => void window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(2));
    expect(vi.mocked(saveCard).mock.calls[1][2]).toEqual({ position: "MID", foot: null });
    act(() => void window.dispatchEvent(new Event("online")));
    await new Promise((r) => setTimeout(r, 20));
    expect(saveCard).toHaveBeenCalledTimes(2);
  });

  it("flush waits for the save on its way, and tries a failed one again", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.pending).toBe(false));
    let fail: (e: Error) => void = () => undefined;
    vi.mocked(saveCard).mockReturnValueOnce(new Promise((_r, reject) => (fail = reject)));
    act(() => result.current.setCard({ position: "MID", foot: null }));
    let flushed = false;
    const flushing = result.current.flush().then(() => (flushed = true));
    await new Promise((r) => setTimeout(r, 20));
    expect(flushed).toBe(false);
    fail(new Error("offline"));
    await flushing;
    expect(saveCard).toHaveBeenCalledTimes(2);
  });

  it("shows the newer foot another device saved, after saving a position", async () => {
    vi.mocked(saveCard).mockResolvedValue({ position: "MID", foot: "both", at: { position: Date.now() + 1000, foot: Date.now() + 1000 } });
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.pending).toBe(false));
    act(() => result.current.setCard({ position: "MID", foot: null }));
    await waitFor(() => expect(result.current.card).toEqual({ position: "MID", foot: "both" }));
  });

  it("says when the account card could not be loaded", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.mocked(fetchCard).mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.failed).toBe(true));
    act(() => void window.dispatchEvent(new Event("online")));
    await waitFor(() => expect(result.current.failed).toBe(false));
    expect(renderHook(() => useCard("u1", "error")).result.current.failed).toBe(true);
    expect(renderHook(() => useCard(null, "off")).result.current.failed).toBe(false);
  });

  it("keeps a new pick when another device's clock runs ahead", async () => {
    const ahead = Date.now() + 60_000;
    vi.mocked(fetchCard).mockResolvedValue(acct({ position: "GK", foot: null }, { position: ahead, foot: null }));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(result.current.card.position).toBe("GK"));
    act(() => result.current.setCard({ position: "DEF", foot: null }));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveCard).mock.calls[0][3]!.position).toBeGreaterThan(ahead);
    expect(result.current.card.position).toBe("DEF");
  });

  it("keeps a pick made during the first fetch when another device's clock runs ahead", async () => {
    const ahead = Date.now() + 60_000;
    let release: (c: StampedCard) => void = () => undefined;
    vi.mocked(fetchCard).mockReturnValue(new Promise((r) => (release = r)));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    act(() => result.current.setCard({ position: "DEF", foot: null }));
    await act(async () => release(acct({ position: "GK", foot: null }, { position: ahead, foot: null })));
    await waitFor(() => expect(saveCard).toHaveBeenCalledTimes(1));
    expect(vi.mocked(saveCard).mock.calls[0][3]!.position).toBeGreaterThan(ahead);
  });

  it("flush waits for a pick made while the first fetch is pending to be saved", async () => {
    let release: (c: StampedCard) => void = () => undefined;
    vi.mocked(fetchCard).mockReturnValue(new Promise((r) => (release = r)));
    const { result } = renderHook(() => useCard("u1", "ready"));
    await waitFor(() => expect(fetchCard).toHaveBeenCalled());
    act(() => result.current.setCard({ position: "MID", foot: null }));
    let savedBeforeFlushed: number | null = null;
    const flushing = result.current.flush().then(() => (savedBeforeFlushed = vi.mocked(saveCard).mock.calls.length));
    await new Promise((r) => setTimeout(r, 20));
    expect(savedBeforeFlushed).toBeNull();
    await act(async () => release(acct({ position: null, foot: null })));
    await flushing;
    expect(savedBeforeFlushed).toBe(1);
  });
});
