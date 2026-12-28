// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSaves } from "./flushSaves";

afterEach(() => vi.useRealTimers());

describe("flushSaves", () => {
  it("gives up after 3 seconds on a save that never finishes", async () => {
    vi.useFakeTimers();
    let done = false;
    void flushSaves([new Promise(() => undefined)]).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(2999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });

  it("waits for every save, and does not throw when one fails", async () => {
    let release: () => void = () => undefined;
    let done = false;
    const flushing = flushSaves([Promise.reject(new Error("offline")), new Promise<void>((r) => (release = r))]).then(() => (done = true));
    await new Promise((r) => setTimeout(r, 20));
    expect(done).toBe(false);
    release();
    await flushing;
  });
});
