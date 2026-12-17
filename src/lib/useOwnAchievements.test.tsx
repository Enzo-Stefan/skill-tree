// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useOwnAchievements } from "./useOwnAchievements";

const rpc = vi.fn(async () => ({ error: null }));
let answer: { data: unknown[] | null; error: { message: string } | null };
vi.mock("../auth/client", () => ({
  loadSupabase: async () => ({ from: () => ({ select: () => ({ eq: () => ({ order: () => ({ order: () => ({ order: () => ({ range: async () => answer }) }) }) }) }) }), rpc }),
}));

beforeEach(() => {
  localStorage.clear();
  rpc.mockClear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const settle = () => act(async () => void (await vi.advanceTimersByTimeAsync(2000)));

describe("useOwnAchievements", () => {
  it("keeps entries in the browser when the table is missing", async () => {
    answer = { data: null, error: { message: "relation does not exist" } };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { result, unmount } = renderHook(() => useOwnAchievements("football", "a", "ready"));
    act(() => result.current.add("First cup", "Details"));
    await settle();
    expect(result.current.items.map((i) => i.title)).toEqual(["First cup"]);
    expect(warn).toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    unmount();
    expect(renderHook(() => useOwnAchievements("football", "a", "ready")).result.current.items).toHaveLength(1);
  });

  it("merges the account's entries and uploads its own", async () => {
    answer = { data: [{ id: "account-0001", title: "From phone", description: "", created_at: "2026-12-01T10:00:00+00:00", deleted: false }], error: null };
    const { result } = renderHook(() => useOwnAchievements("football", "a", "ready"));
    act(() => result.current.add("From laptop", "Details"));
    await settle();
    await settle();
    expect(result.current.items.map((i) => i.title)).toEqual(["From phone", "From laptop"]);
    expect(rpc).toHaveBeenCalledWith("save_own_achievements", expect.objectContaining({ p_tree_id: "football" }));
  });

  it("merges an entry another tab saved instead of overwriting it", async () => {
    answer = { data: [], error: null };
    const { result } = renderHook(() => useOwnAchievements("football", null, "off"));
    act(() => result.current.add("Mine", "Here"));
    const stored = JSON.parse(localStorage.getItem("skill-tree:football:own")!);
    const other = { id: "other-tab-1", title: "Theirs", description: "There", createdAt: "2026-12-01T10:00:00.000Z", deleted: false };
    localStorage.setItem("skill-tree:football:own", JSON.stringify({ ...stored, items: [...stored.items, other] }));
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: "skill-tree:football:own" })));
    expect(result.current.items.map((i) => i.title).sort()).toEqual(["Mine", "Theirs"]);
    act(() => result.current.add("Third", "Again"));
    expect(JSON.parse(localStorage.getItem("skill-tree:football:own")!).items).toHaveLength(3);
  });
});
