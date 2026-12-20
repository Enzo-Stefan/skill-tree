// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { FOIL_FILL, TIER_PIPS } from "./mastery";
import { StickerFace } from "./StickerFace";

afterEach(cleanup);

const node = (c: HTMLElement) => c.querySelector<HTMLElement>(".skill-node")!;

describe("StickerFace", () => {
  it("is hidden from assistive tech and shows the card number", () => {
    const { container } = render(<StickerFace state="available" number={7} open="GO" />);
    expect(node(container).getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".card-no")!.textContent).toBe("7");
  });

  it("shows what an open skill offers, a lock when locked, and a silhouette when done", () => {
    const open = render(<StickerFace state="available" number={1} open="GO" />);
    expect(open.container.querySelector(".card-art")!.textContent).toBe("GO");
    cleanup();
    const locked = render(<StickerFace state="locked" number={1} open="GO" />);
    expect(locked.container.querySelector(".card-art rect")).not.toBeNull();
    expect(locked.container.querySelector(".silhouette")).toBeNull();
    cleanup();
    const done = render(<StickerFace state="done" number={1} open="GO" />);
    expect(done.container.querySelector(".silhouette")).not.toBeNull();
  });

  it.each(["bronze", "silver", "gold"] as const)("fills the foil and shows the pips for %s mastery on a done skill", (tier) => {
    const { container } = render(<StickerFace state="done" number={1} tier={tier} open="GO" />);
    expect(node(container).dataset.tier).toBe(tier);
    expect(node(container).style.getPropertyValue("--foil")).toBe(String(FOIL_FILL[tier]));
    expect(container.querySelectorAll(`.mastery.${tier} i`)).toHaveLength(TIER_PIPS[tier]);
  });

  it("shows no foil or pips on a skill that is not done, even with a tier", () => {
    const { container } = render(<StickerFace state="available" number={1} tier="gold" open="GO" />);
    expect(node(container).style.getPropertyValue("--foil")).toBe("0");
    expect(container.querySelector(".mastery")).toBeNull();
  });
});
