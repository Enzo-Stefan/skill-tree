import { describe, expect, it } from "vitest";
import { THEORY_LEVELS, THEORY_POSITIONS, THEORY_QUESTIONS, THEORY_TIERS } from "./theory";
import { theoryEs } from "./es/theory";
import { quantities } from "./translations.test";

describe("play of the day questions", () => {
  it("has 3 position-neutral questions for each of the 4 levels", () => {
    expect(THEORY_QUESTIONS).toHaveLength(12);
    for (const level of THEORY_LEVELS) {
      const own = THEORY_QUESTIONS.filter((q) => q.level === level);
      expect(own, level).toHaveLength(3);
      expect(own.every((q) => q.position === "any"), level).toBe(true);
    }
  });

  it("has unique ids and valid levels and positions", () => {
    expect(new Set(THEORY_QUESTIONS.map((q) => q.id)).size).toBe(THEORY_QUESTIONS.length);
    for (const q of THEORY_QUESTIONS) {
      expect(THEORY_LEVELS, q.id).toContain(q.level);
      expect(THEORY_POSITIONS, q.id).toContain(q.position);
    }
  });

  it("has 3 or 4 options per question with one best, at most one creative and at least one miss", () => {
    for (const q of THEORY_QUESTIONS) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.options.length, q.id).toBeLessThanOrEqual(4);
      const count = (tier: string) => q.options.filter((o) => o.tier === tier).length;
      expect(count("best"), q.id).toBe(1);
      expect(count("creative"), q.id).toBeLessThanOrEqual(1);
      expect(count("miss"), q.id).toBeGreaterThanOrEqual(1);
      expect(new Set(q.options.map((o) => o.id)).size, q.id).toBe(q.options.length);
      for (const o of q.options) {
        expect(THEORY_TIERS, q.id).toContain(o.tier);
        expect(o.text.trim(), q.id).not.toBe("");
        expect(o.why.trim(), q.id).not.toBe("");
      }
      expect(q.scenario.trim(), q.id).not.toBe("");
      expect(q.concept.trim(), q.id).not.toBe("");
    }
  });
});

describe("Spanish play of the day", () => {
  it("has words for every question and option, and no id the app doesn't have", () => {
    expect(Object.keys(theoryEs).sort()).toEqual(THEORY_QUESTIONS.map((q) => q.id).sort());
    for (const q of THEORY_QUESTIONS) {
      const es = theoryEs[q.id]!;
      expect(Object.keys(es.options).sort(), q.id).toEqual(q.options.map((o) => o.id).sort());
      expect(es.scenario.trim(), q.id).not.toBe("");
      expect(es.concept.trim(), q.id).not.toBe("");
      for (const o of q.options) {
        expect(es.options[o.id]!.text.trim(), q.id).not.toBe("");
        expect(es.options[o.id]!.why.trim(), q.id).not.toBe("");
      }
    }
  });

  it("is not left in English", () => {
    for (const q of THEORY_QUESTIONS) {
      const es = theoryEs[q.id]!;
      expect(es.scenario, q.id).not.toBe(q.scenario);
      expect(es.concept, q.id).not.toBe(q.concept);
      for (const o of q.options) {
        expect(es.options[o.id]!.text, q.id).not.toBe(o.text);
        expect(es.options[o.id]!.why, q.id).not.toBe(o.why);
      }
    }
  });

  it("keeps every number the English text has", () => {
    for (const q of THEORY_QUESTIONS) {
      const es = theoryEs[q.id]!;
      expect(quantities(es.scenario, "es"), q.id).toEqual(quantities(q.scenario, "en"));
      for (const o of q.options) {
        expect(quantities(es.options[o.id]!.text, "es"), `${q.id}.${o.id}`).toEqual(quantities(o.text, "en"));
        expect(quantities(es.options[o.id]!.why, "es"), `${q.id}.${o.id}`).toEqual(quantities(o.why, "en"));
      }
    }
  });
});
