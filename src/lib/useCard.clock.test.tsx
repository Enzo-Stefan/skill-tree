// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useCard } from "./useCard";

// The real fetchCard and saveCard over a fake row, so a save re-reads what another device wrote.
const db = vi.hoisted(() => ({ row: null as Record<string, unknown> | null, fail: false, writes: 0 }));
vi.mock("../auth/client", () => ({
  loadSupabase: vi.fn(async () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: db.row, error: null }) }) }),
      upsert: async (row: Record<string, unknown>) => {
        if (db.fail) return { error: { message: "offline" } };
        db.row = row;
        db.writes++;
        return { error: null };
      },
    }),
  })),
}));

const HOUR = 3_600_000;
const iso = (ms: number) => new Date(ms).toISOString();
/** Another device, whose clock runs an hour ahead, saves. */
const otherDevice = (position: string, foot: string) => {
  const ahead = Date.now() + HOUR;
  db.row = { player_position: position, preferred_foot: foot, position_at: iso(ahead), foot_at: iso(ahead) };
  return ahead;
};
const loaded = async () => {
  db.row = { player_position: "GK", preferred_foot: "left", position_at: iso(1000), foot_at: iso(1000) };
  const hook = renderHook(() => useCard("u1", "ready"));
  await waitFor(() => expect(hook.result.current.pending).toBe(false));
  return hook;
};

beforeEach(() => {
  localStorage.clear();
  db.fail = false;
  db.writes = 0;
});
afterEach(cleanup);

describe("a new card pick against another device's fast clock", () => {
  it("keeps the new position, and the other device's foot", async () => {
    const { result } = await loaded();
    const ahead = otherDevice("CB", "both");
    act(() => result.current.setCard({ position: "ST", foot: "left" }));
    await waitFor(() => expect(db.writes).toBe(1));
    expect(db.row).toEqual(expect.objectContaining({ player_position: "ST", preferred_foot: "both", position_at: iso(ahead + 1), foot_at: iso(ahead) }));
    await waitFor(() => expect(result.current.card).toEqual({ position: "ST", foot: "both" }));
  });

  it("keeps the new foot, and the other device's position", async () => {
    const { result } = await loaded();
    otherDevice("CB", "both");
    act(() => result.current.setCard({ position: "GK", foot: "right" }));
    await waitFor(() => expect(result.current.card).toEqual({ position: "CB", foot: "right" }));
    expect(db.row).toEqual(expect.objectContaining({ player_position: "CB", preferred_foot: "right" }));
  });

  it("keeps a pick made while the progress was still loading", async () => {
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "GK", foot: "left", userId: "u1", at: { position: 1000, foot: 1000 } }));
    otherDevice("CB", "left");
    const { result, rerender } = renderHook(({ status }: { status: "loading" | "ready" }) => useCard("u1", status), { initialProps: { status: "loading" as "loading" | "ready" } });
    act(() => result.current.setCard({ position: "ST", foot: "left" }));
    rerender({ status: "ready" });
    await waitFor(() => expect(db.writes).toBe(1));
    expect(db.row).toEqual(expect.objectContaining({ player_position: "ST" }));
    expect(result.current.card.position).toBe("ST");
  });

  it("keeps the pick when its first save failed and is retried", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { result } = await loaded();
    db.fail = true;
    act(() => result.current.setCard({ position: "ST", foot: "left" }));
    await waitFor(() => expect(console.warn).toHaveBeenCalled());
    otherDevice("CB", "left");
    db.fail = false;
    await act(() => result.current.flush());
    expect(db.row).toEqual(expect.objectContaining({ player_position: "ST" }));
    expect(result.current.card.position).toBe("ST");
  });

  it("no longer favours a pick once it has been saved", async () => {
    const { result } = await loaded();
    act(() => result.current.setCard({ position: "ST", foot: "left" }));
    await waitFor(() => expect(db.writes).toBe(1));
    otherDevice("CB", "left");
    act(() => result.current.setCard({ position: "ST", foot: "right" }));
    await waitFor(() => expect(result.current.card).toEqual({ position: "CB", foot: "right" }));
  });

  it("shows the latest of two quick picks while the first is being saved", async () => {
    const { result } = await loaded();
    otherDevice("CB", "left");
    const seen: (string | null)[] = [];
    act(() => result.current.setCard({ position: "ST", foot: "left" }));
    act(() => result.current.setCard({ position: "CM", foot: "left" }));
    await waitFor(() => {
      seen.push(result.current.card.position);
      expect(db.writes).toBe(2);
    });
    await act(() => result.current.flush());
    expect(db.row).toEqual(expect.objectContaining({ player_position: "CM" }));
    expect(result.current.card.position).toBe("CM");
    expect(seen).not.toContain("ST");
  });
});
