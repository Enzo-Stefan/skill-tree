import { describe, expect, it } from "vitest";
import { football } from "../data/football";
import { weights } from "../data/weights";
import type { Skill } from "../types";
import { needsTest, TEST_REQUIRED_FROM_ROW } from "./testGate";

const gated = (tree: { skills: Skill[] }) => tree.skills.filter(needsTest).map((s) => s.id);

describe("needsTest", () => {
  it("gates the advanced skills of each branch in football", () => {
    expect(gated(football)).toEqual(["bc4", "bc5", "ps4", "ps5", "dr4", "dr5", "sh4", "sh5", "df3", "df5", "ft4", "ft5"]);
  });

  it("gates the fourth and fifth skill of each branch in weights", () => {
    expect(gated(weights)).toEqual(["lg4", "lg5", "pw4", "pw5", "cr4", "cr5", "ip4", "ip5"]);
  });

  it("never gates the start and final skills, or a skill with no counter or timer", () => {
    for (const tree of [football, weights]) {
      for (const s of tree.skills.filter((x) => x.branch === null)) expect(needsTest(s), `${tree.id} ${s.id}`).toBe(false);
    }
    const base = football.skills.find((s) => s.id === "bc4")!;
    expect(needsTest(base)).toBe(true);
    expect(needsTest({ ...base, check: { kind: "done" } })).toBe(false);
    expect(needsTest({ ...base, check: undefined })).toBe(false);
  });

  it("only gates from the gating tier down", () => {
    const base = football.skills.find((s) => s.id === "bc1")!;
    expect(needsTest({ ...base, row: TEST_REQUIRED_FROM_ROW - 1 })).toBe(false);
    expect(needsTest({ ...base, row: TEST_REQUIRED_FROM_ROW })).toBe(true);
  });

  it("only gates skills that test mode can run, so nobody is left without a way to pass", () => {
    for (const tree of [football, weights]) {
      for (const s of tree.skills.filter(needsTest)) expect(s.check?.kind, `${tree.id} ${s.id}`).not.toBe("done");
    }
  });
});

describe("which skills stay exempt", () => {
  const doneChecks = (tree: { skills: Skill[] }) => tree.skills.filter((s) => s.check?.kind === "done").map((s) => s.id);

  it("pins the skills with no counter or timer, so a data change can't gate or ungate them unnoticed", () => {
    expect(doneChecks(football)).toEqual(["df1", "ft1", "final"]);
    expect(doneChecks(weights)).toEqual(["root", "final"]);
    for (const tree of [football, weights]) {
      for (const s of tree.skills.filter((x) => x.check?.kind === "done")) expect(needsTest(s), `${tree.id} ${s.id}`).toBe(false);
    }
  });
});

describe("existing passes stay passed", () => {
  it("keeps a saved advanced skill in the loaded progress", async () => {
    const { loadProgress, saveProgress } = await import("./progress");
    const store = new Map<string, string>();
    const real = globalThis.localStorage;
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as Storage;
    try {
      saveProgress(football.id, new Set(["root", "bc4", "ft5"]));
      expect([...loadProgress(football)].sort()).toEqual(["bc4", "ft5", "root"]);
    } finally {
      globalThis.localStorage = real;
    }
  });
});

describe("the 'test required' hint is written in every language", () => {
  it("has non-empty English and Spanish text", async () => {
    const { en } = await import("../i18n/en");
    const { es } = await import("../i18n/es");
    expect(en.panel.testRequired.length).toBeGreaterThan(10);
    expect(es.panel.testRequired.length).toBeGreaterThan(10);
    expect(es.panel.testRequired).not.toBe(en.panel.testRequired);
  });
});
