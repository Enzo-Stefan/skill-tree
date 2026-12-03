// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CARD_TIERS, cardTier } from "../data/cardTiers";
import { football } from "../data/football";
import { es } from "../i18n/es";
import { computeRatings, levelStepOf, MAX_RATING } from "../lib/ratings";
import { PlayerCard } from "./PlayerCard";

const css = readFileSync("src/components/playerCard.css", "utf8");
const tree = football;
const ratingsOf = (overall: number) => ({ overall, branches: Object.fromEntries(tree.branches.map((b) => [b.id, overall])) });

afterEach(cleanup);

describe("card finishes", () => {
  it.each([
    [0, "glass"],
    [24, "glass"],
    [25, "frost"],
    [49, "frost"],
    [50, "aurora"],
    [74, "aurora"],
    [75, "prism"],
    [MAX_RATING, "prism"],
  ])("overall %i is %s", (overall, id) => {
    expect(cardTier(overall)).toBe(id);
  });

  it.each([
    [10, "Glass finish", 1],
    [25, "Frost finish", 2],
    [50, "Aurora finish", 3],
    [75, "Prism finish", 4],
  ])("names the finish of overall %i in text and counts it in marks", (overall, label, marks) => {
    const { container } = render(<PlayerCard tree={tree} ratings={ratingsOf(overall)} history={[]} hasProgress />);
    expect(screen.getByText(label)).toBeTruthy();
    expect(container.querySelectorAll(".pc-pips .on")).toHaveLength(marks);
  });

  it("has Spanish names", () => {
    expect(CARD_TIERS.map((c) => es.playerCard.finish(es.playerCard.finishes[c.id]))).toEqual(["Acabado Cristal", "Acabado Escarcha", "Acabado Boreal", "Acabado Prisma"]);
  });
});

describe("card identity", () => {
  it("shows rank, position and foot", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={ratingsOf(30)} history={[]} hasProgress rank="Academy" card={{ position: "MID", foot: null }} />);
    expect([...container.querySelectorAll(".pc-facts dd")].map((d) => d.textContent)).toEqual(["Academy", "MID", "Not set"]);
  });

  it("has a calm empty state on the first finish, without a rating", () => {
    const { container } = render(<PlayerCard tree={tree} ratings={ratingsOf(80)} history={[]} hasProgress={false} rank="Sunday League" />);
    expect(screen.getByText("Glass finish")).toBeTruthy();
    expect(screen.getByText("Sunday League")).toBeTruthy();
    expect(container.querySelector(".pc-blank")).not.toBeNull();
    expect(container.querySelector(".player-overall, .pc-shape")).toBeNull();
  });
});

describe("browser seeds for each finish", () => {
  // The same data as the localStorage recipes in the pull request.
  it.each([
    [6, null, 1, 10, "glass"],
    [16, null, 1, 30, "frost"],
    [32, null, 1, 60, "aurora"],
    [32, "expert", 4, 85, "prism"],
  ])("the first %i skills at level %s %i give %s", (count, level, step, rating, id) => {
    const done = new Set(tree.skills.slice(0, count).map((s) => s.id));
    const { overall } = computeRatings({ tree, done, levelStep: levelStepOf(tree, level, step) });
    expect([overall, cardTier(overall)]).toEqual([rating, id]);
  });
});

/** WCAG relative luminance of an [r, g, b] colour. */
const luminance = (c: number[]) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (top: number[], under: number[], alpha: number) => top.map((v, i) => v * alpha + under[i] * (1 - alpha));

describe("card contrast", () => {
  const tokens = readFileSync("src/tokens.css", "utf8");
  /** Dark is the first definition of a token, light the second. */
  const token = (name: string, theme: number) => rgb([...tokens.matchAll(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "gi"))][theme][1]);
  const finishes = CARD_TIERS.map((c) => {
    const rule = c.id === "glass" ? css.match(/\.card\.player-card \{[^}]*\}/)![0] : css.match(new RegExp(`\\[data-finish="${c.id}"\\] \\{[^}]*\\}`))![0];
    const hues = [...rule.matchAll(/--pc-hue(?:-2)?: (#[0-9a-f]{6})/g)].map((m) => rgb(m[1]));
    return { id: c.id, hues, tint: Number(rule.match(/--pc-tint: (\d+)%/)![1]) / 100 };
  });

  it.each(finishes)("keeps text AA on the $id finish in dark and light", ({ hues, tint }) => {
    for (const theme of [0, 1]) {
      for (const under of [token("bg", theme), token("glass-solid", theme)]) {
        const glass = mix(token("glass-solid", theme), under, 0.78);
        for (const hue of hues) {
          // Worst case: the surface tint and the sheen on top of each other, and the shape behind the overall.
          const surface = mix(hue, mix(hue, glass, tint), tint);
          expect(contrast(token("fg-2", theme), surface)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(token("fg", theme), mix(hue, surface, 0.16))).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

describe("card stylesheet", () => {
  it("falls back to a solid surface and stops the sheen when asked", () => {
    expect(css).toMatch(/@supports not \(\(backdrop-filter/);
    expect(css).toMatch(/prefers-reduced-transparency: reduce\)[^}]*background-color: var\(--glass-solid\)/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[^}]*animation: none/);
    expect(css).toMatch(/\.player-pick \.btn \{ min-width: 44px/);
    // The caption sits over the shape, where only --fg stays AA.
    expect(css).toMatch(/\.player-overall \.card-note \{ color: var\(--fg\);/);
  });
});
