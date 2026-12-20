// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { football as tree } from "../data/football";
import { t } from "../i18n";
import { useShareFlow } from "./useShareFlow";

afterEach(cleanup);

const branch = tree.branches[0];
const inBranch = tree.skills.filter((s) => s.branch === branch.id);
const passed = inBranch[0];

const flow = (done: string[]) =>
  renderHook(() => useShareFlow({ tree, done: new Set(done), tiers: new Map(), playerRungName: null, streak: 2 }));

describe("useShareFlow", () => {
  it("starts with nothing open", () => {
    const { result } = flow([]);
    expect(result.current.sharing).toBeNull();
    expect(result.current.sharingCard).toBeNull();
  });

  it("shareProgress opens the progress share with the passed count, and setSharing(null) closes it", () => {
    const { result } = flow([passed.id]);
    act(() => result.current.shareProgress());
    expect(result.current.sharing).toMatchObject({ done: 1, total: tree.skills.length });
    act(() => result.current.setSharing(null));
    expect(result.current.sharing).toBeNull();
  });

  it("shareSticker opens a card share for a passed skill and ignores one that is not passed", () => {
    const { result } = flow([passed.id]);
    act(() => result.current.shareSticker(inBranch[1].id));
    expect(result.current.sharingCard).toBeNull();
    act(() => result.current.shareSticker(passed.id));
    expect(result.current.sharingCard?.custom.title).toBe(t.share.cardTitle);
    expect(result.current.sharingCard?.custom.text).toContain(passed.name);
    expect(result.current.sharingCard?.custom.fileName).toBe("my-card.png");
    act(() => result.current.setSharingCard(null));
    expect(result.current.sharingCard).toBeNull();
  });

  it("sharePage opens the album page share for a branch and ignores an unknown one", () => {
    const { result } = flow([passed.id]);
    act(() => result.current.sharePage("nope"));
    expect(result.current.sharingCard).toBeNull();
    act(() => result.current.sharePage(branch.id));
    expect(result.current.sharingCard?.custom.title).toBe(t.share.pageTitle);
    expect(result.current.sharingCard?.custom.text).toBe(t.share.pageText(branch.name, 1, inBranch.length));
    expect(result.current.sharingCard?.custom.fileName).toBe("my-album-page.png");
  });
});
