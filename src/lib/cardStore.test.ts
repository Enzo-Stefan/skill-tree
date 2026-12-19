// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { cleanCard, loadStored, mergeCard, reconcileCard, sameCard, storeCard } from "./cardStore";

beforeEach(() => localStorage.clear());

describe("card store", () => {
  it("keeps only values from the allowed lists", () => {
    expect(cleanCard({ position: "MID", foot: "left" })).toEqual({ position: "MID", foot: "left" });
    expect(cleanCard({ position: "STRIKER", foot: 3 })).toEqual({ position: null, foot: null });
    expect(cleanCard(null)).toEqual({ position: null, foot: null });
    expect(cleanCard("x")).toEqual({ position: null, foot: null });
  });

  const at = (position: number | null, foot: number | null) => ({ position, foot });
  const stamped = (position: "GK" | "FWD" | null, foot: "both" | null, a = at(null, null)) => ({ position, foot, at: a });

  it("lets the account's value win without stamps, and fills gaps from this browser", () => {
    expect(mergeCard(stamped("GK", null), stamped("FWD", "both"))).toEqual(stamped("GK", "both"));
    expect(mergeCard(stamped(null, null), stamped(null, null))).toEqual(stamped(null, null));
  });

  it("lets the later change win per field, including a change to none", () => {
    expect(mergeCard(stamped(null, null, at(2000, null)), stamped("FWD", null, at(1000, null)))).toEqual(stamped(null, null, at(2000, null)));
    expect(mergeCard(stamped("GK", null, at(2000, null)), stamped(null, null, at(3000, null)))).toEqual(stamped(null, null, at(3000, null)));
    expect(mergeCard(stamped("GK", null, at(1000, null)), stamped("FWD", null, at(2000, null))).position).toBe("FWD");
  });

  it("compares cards by value", () => {
    expect(sameCard({ position: "GK", foot: null }, { position: "GK", foot: null })).toBe(true);
    expect(sameCard({ position: "GK", foot: null }, { position: "GK", foot: "left" })).toBe(false);
  });

  it("remembers which account the card belongs to, and treats the old unstamped format as signed out", () => {
    storeCard({ position: "DEF", foot: null }, "u1");
    expect(loadStored()).toEqual({ card: { position: "DEF", foot: null }, at: at(null, null), userId: "u1" });
    storeCard({ position: "DEF", foot: null }, "u1", at(1000, 2000));
    expect(loadStored().at).toEqual(at(1000, 2000));
    storeCard({ position: "DEF", foot: null });
    expect(loadStored().userId).toBeNull();
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "MID", foot: "left" }));
    expect(loadStored()).toEqual({ card: { position: "MID", foot: "left" }, at: at(null, null), userId: null });
    localStorage.setItem("skill-tree:card", JSON.stringify({ position: "MID", foot: null, userId: 5 }));
    expect(loadStored().userId).toBeNull();
  });

  it("keeps the detailed positions and the old group positions", () => {
    storeCard({ position: "CDM", foot: null });
    expect(loadStored().card.position).toBe("CDM");
    storeCard({ position: "DEF", foot: null });
    expect(loadStored().card.position).toBe("DEF");
  });

  it("falls back to an empty card when the stored value is malformed", () => {
    localStorage.setItem("skill-tree:card", "{not json");
    expect(loadStored().card).toEqual({ position: null, foot: null });
  });

  describe("reconcileCard", () => {
    const none = { position: false, foot: false };
    const account = stamped("GK", null);
    const local = stamped("FWD", "both");

    it("fills the account's gaps from a signed-out card or the same user's card", () => {
      expect(reconcileCard(account, local, null, "u1", none)).toEqual(stamped("GK", "both"));
      expect(reconcileCard(account, local, "u1", "u1", none)).toEqual(stamped("GK", "both"));
    });

    it("ignores another user's card", () => {
      expect(reconcileCard(account, local, "u2", "u1", none)).toEqual(account);
    });

    it("keeps fields the player changed meanwhile, even over the account's value", () => {
      expect(reconcileCard(account, local, "u2", "u1", { position: true, foot: false })).toEqual(stamped("FWD", null));
    });
  });
});
