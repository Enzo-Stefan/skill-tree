// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { THEORY_QUESTIONS, type TheoryQuestion } from "../data/theory";
import { CHALLENGES } from "../data/challenges";
import { THEORY_CAP, XP_AMOUNTS } from "../data/xp";
import { challengeDone, challengeProgress, dailyPool, THEORY_DAILY_FROM } from "./challenges";
import { applyChallengeRewards } from "./challengeRewards";
import { xpPerWeek } from "./career";
import { applyPlay, cleanAnswer, loadAnswer, loadShown, optionOrder, pickPlay, playWords, playXp, saveAnswer, saveShown, theoryDaysFromLedger } from "./theory";
import { amountFor, mergeEvents, resetLedger, revoke, theoryKey, totalXp } from "./xp";

const NOW = "2026-12-06T10:00:00.000Z";
const DAY = "2026-12-06";
const ids = (q: TheoryQuestion | null) => q?.id;

const q = (id: string, level: TheoryQuestion["level"], position: TheoryQuestion["position"]): TheoryQuestion => ({
  id,
  level,
  position,
  scenario: id,
  concept: id,
  options: [
    { id: "a", text: "a", tier: "best", why: "a" },
    { id: "b", text: "b", tier: "miss", why: "b" },
    { id: "c", text: "c", tier: "good", why: "c" },
  ],
});

describe("pickPlay", () => {
  it("gives the same question for the same day, level and position", () => {
    expect(ids(pickPlay(DAY, "advanced", null))).toBe(ids(pickPlay(DAY, "advanced", null)));
  });

  it("only gives questions of the player's level", () => {
    for (const level of ["beginner", "intermediate", "advanced", "expert"]) {
      for (let d = 1; d <= 9; d++) expect(pickPlay(`2026-12-0${d}`, level, null)?.level).toBe(level);
    }
  });

  it("changes with the day and goes through every question of the level", () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 9; d++) seen.add(pickPlay(`2026-12-0${d}`, "intermediate", null)!.id);
    expect(seen.size).toBe(3);
    expect(ids(pickPlay("2026-12-01", "intermediate", null))).not.toBe(ids(pickPlay("2026-12-02", "intermediate", null)));
  });

  it("changes with the level", () => {
    expect(pickPlay(DAY, "beginner", null)?.level).not.toBe(pickPlay(DAY, "expert", null)?.level);
  });

  it("falls back to beginner with no level or an unknown one", () => {
    expect(pickPlay(DAY, null, null)?.level).toBe("beginner");
    expect(pickPlay(DAY, "legend", null)?.level).toBe("beginner");
    expect(ids(pickPlay(DAY, null, null))).toBe(ids(pickPlay(DAY, "beginner", null)));
  });

  it("uses only position-neutral questions when no position is set, and adds the player's own position", () => {
    const pool = [q("a-any", "beginner", "any"), q("b-gk", "beginner", "GK"), q("c-fwd", "beginner", "FWD")];
    const none = new Set<string>();
    const gk = new Set<string>();
    for (let d = 1; d <= 9; d++) {
      none.add(pickPlay(`2026-12-0${d}`, "beginner", null, pool)!.id);
      gk.add(pickPlay(`2026-12-0${d}`, "beginner", "GK", pool)!.id);
    }
    expect([...none]).toEqual(["a-any"]);
    expect([...gk].sort()).toEqual(["a-any", "b-gk"]);
  });

  it("gives each specific position the questions of its group", () => {
    const pool = (["GK", "DEF", "MID", "FWD"] as const).map((p) => q(p, "beginner", p));
    const groups = { GK: ["GK"], DEF: ["DEF", "RB", "LB", "CB", "RWB", "LWB"], MID: ["MID", "CDM", "CM", "CAM", "RM", "LM"], FWD: ["FWD", "RW", "LW", "CF", "ST"] };
    for (const [group, positions] of Object.entries(groups)) {
      for (const position of positions) expect(pickPlay(DAY, "beginner", position, pool)?.id, position).toBe(group);
    }
  });

  it("falls back to beginner when a level has no question, and to nothing when the pool is empty", () => {
    const pool = [q("only", "beginner", "any")];
    expect(pickPlay(DAY, "expert", null, pool)?.id).toBe("only");
    expect(pickPlay(DAY, "expert", null, [])).toBeNull();
  });
});

describe("optionOrder", () => {
  const question = THEORY_QUESTIONS.find((x) => x.options.length === 4)!;

  it("is stable for a day and keeps every option once", () => {
    expect(optionOrder(question, DAY)).toEqual(optionOrder(question, DAY));
    expect([...optionOrder(question, DAY)].sort()).toEqual(question.options.map((o) => o.id).sort());
  });

  it("does not always put the creative or the best option in the same place", () => {
    const place = new Set<number>();
    for (let d = 1; d <= 28; d++) place.add(optionOrder(question, `2026-12-${String(d).padStart(2, "0")}`).indexOf(question.options.find((o) => o.tier === "creative")!.id));
    expect(place.size).toBeGreaterThan(1);
  });
});

describe("scoring", () => {
  it("pays best 20, creative 30, good 12 and a miss 5", () => {
    expect(XP_AMOUNTS.theory).toEqual({ best: 20, creative: 30, good: 12, miss: 5 });
    expect(THEORY_CAP).toBe(30);
    for (const [tier, xp] of [["best", 20], ["creative", 30], ["good", 12], ["miss", 5]] as const) {
      expect(totalXp(applyPlay([], DAY, tier, NOW))).toBe(xp);
    }
  });
});

describe("theory XP key", () => {
  it("is worth the daily cap for a valid day and nothing for an invalid key", () => {
    expect(amountFor("theory:2026-12-06")).toBe(THEORY_CAP);
    expect(amountFor(theoryKey(DAY))).toBe(THEORY_CAP);
    for (const bad of ["theory:today", "theory:2026-12-06:x", "theory:2026-12", "theory:", "theory"]) expect(amountFor(bad), bad).toBeNull();
  });

  it("pays once a day: a second answer the same day does nothing", () => {
    const first = applyPlay([], DAY, "good", NOW);
    expect(applyPlay(first, DAY, "creative", "2026-12-06T11:00:00.000Z")).toBe(first);
    expect(totalXp(first)).toBe(12);
  });

  it("pays again on another day", () => {
    const two = applyPlay(applyPlay([], DAY, "best", NOW), "2026-12-07", "best", NOW);
    expect(totalXp(two)).toBe(40);
  });

  it("pays once when two devices answer the same day and merge", () => {
    const a = applyPlay([], DAY, "best", NOW);
    const b = applyPlay([], DAY, "creative", "2026-12-06T10:05:00.000Z");
    const merged = mergeEvents(a, b);
    expect(merged.filter((e) => e.key === theoryKey(DAY))).toHaveLength(1);
    expect(totalXp(merged)).toBeLessThanOrEqual(THEORY_CAP);
    expect(mergeEvents(b, a)).toEqual(merged);
  });

  it("is switched off by a reset, and a day's play is found in the ledger only while on", () => {
    const events = applyPlay([], DAY, "best", NOW);
    expect(theoryDaysFromLedger(events)).toEqual([DAY]);
    expect(theoryDaysFromLedger(resetLedger(events, DAY, "2026-12-06T12:00:00.000Z"))).toEqual([]);
    expect(theoryDaysFromLedger(revoke(events, theoryKey(DAY), NOW))).toEqual([]);
  });

  it("pays the new answer's amount when a day is played again after a reset", () => {
    const missed = applyPlay([], DAY, "miss", NOW);
    expect(totalXp(missed)).toBe(playXp("miss"));
    const reset = resetLedger(missed, DAY, "2026-12-06T12:00:00.000Z");
    const replayed = applyPlay(reset, DAY, "creative", "2026-12-06T13:00:00.000Z");
    expect(totalXp(replayed)).toBe(playXp("creative"));
    expect(applyPlay(replayed, DAY, "best", "2026-12-06T14:00:00.000Z")).toBe(replayed);
  });

  it("keeps the replayed amount through a sync with the copy saved before the replay", () => {
    const account = resetLedger(applyPlay([], DAY, "miss", NOW), DAY, "2026-12-06T12:00:00.000Z");
    const replayed = applyPlay(account, DAY, "creative", "2026-12-06T13:00:00.000Z");
    for (const merged of [mergeEvents(account, replayed), mergeEvents(replayed, account)]) {
      expect(totalXp(merged)).toBe(playXp("creative"));
      expect(theoryDaysFromLedger(merged)).toEqual([DAY]);
      expect(xpPerWeek(merged, DAY, 1)[0]).toMatchObject({ xp: playXp("creative"), undated: false });
    }
  });

  it("counts toward the week of its day in the career XP", () => {
    const events = applyPlay([], DAY, "best", NOW);
    const weeks = xpPerWeek(events, DAY, 1);
    expect(weeks.reduce((sum, w) => sum + w.xp, 0)).toBe(20);
    expect(weeks.every((w) => !w.undated)).toBe(true);
  });
});

describe("theoryDay challenge", () => {
  const challenge = CHALLENGES.find((c) => c.id === "d-theory")!;
  const ctx = (theoryDays?: string[]) => ({ practiceDays: [], sessions: [], passDays: [], theoryDays });

  it("is a daily challenge that is done only when today's play is answered", () => {
    expect(challenge.period).toBe("daily");
    expect(challengeProgress(challenge, DAY, ctx())).toEqual({ have: 0, need: 1 });
    expect(challengeDone(challenge, DAY, ctx(["2026-12-05"]))).toBe(false);
    expect(challengeDone(challenge, DAY, ctx([DAY]))).toBe(true);
  });

  it("is only given on the football tree, from its start day so the rotation does not change on deploy day", () => {
    const before = new Date(Date.parse(`${THEORY_DAILY_FROM}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
    expect(dailyPool("football", THEORY_DAILY_FROM)).toContain(challenge);
    expect(dailyPool("football", before)).not.toContain(challenge);
    expect(dailyPool("weights", THEORY_DAILY_FROM)).not.toContain(challenge);
    expect(dailyPool(undefined, THEORY_DAILY_FROM)).not.toContain(challenge);
  });

  it("pays the daily challenge once the play is in the ledger", () => {
    const answered = applyPlay([], DAY, "best", NOW);
    let found = "";
    for (let d = 1; d <= 28 && !found; d++) {
      const day = `2027-01-${String(d).padStart(2, "0")}`;
      const rewards = applyChallengeRewards(applyPlay([], day, "best", NOW), { practiceDays: [], sessions: [], today: day, treeId: "football" }, NOW, []);
      if (rewards.some((e) => e.key === `challenge:d-theory:${day}`)) found = day;
    }
    expect(found).not.toBe("");
    expect(applyChallengeRewards(answered, { practiceDays: [], sessions: [], today: DAY, treeId: "weights" }, NOW, []).some((e) => e.key.startsWith("challenge:d-theory"))).toBe(false);
    expect(applyChallengeRewards([], { practiceDays: [], sessions: [], today: found, treeId: "football" }, NOW, []).some((e) => e.key.startsWith("challenge:d-theory"))).toBe(false);
  });
});

describe("answers kept on the device", () => {
  const question = THEORY_QUESTIONS[0]!;

  it("saves and loads today's answer, per tree", () => {
    localStorage.clear();
    saveAnswer("football", { day: DAY, qid: question.id, optionId: "a" });
    expect(loadAnswer("football")).toEqual({ day: DAY, qid: question.id, optionId: "a" });
    expect(loadAnswer("weights")).toBeNull();
  });

  it("ignores anything that is not a known question, option and day", () => {
    expect(cleanAnswer({ day: DAY, qid: "nope", optionId: "a" })).toBeNull();
    expect(cleanAnswer({ day: DAY, qid: question.id, optionId: "zzz" })).toBeNull();
    expect(cleanAnswer({ day: "today", qid: question.id, optionId: "a" })).toBeNull();
    expect(cleanAnswer(null)).toBeNull();
    expect(cleanAnswer("x")).toBeNull();
  });
});

describe("the day's shown question", () => {
  it("is kept by id only, so both languages word the same question", () => {
    localStorage.clear();
    const question = THEORY_QUESTIONS[0]!;
    saveShown("football", { day: DAY, qid: question.id });
    expect(loadShown("football")).toEqual({ day: DAY, qid: question.id });
    expect(loadShown("weights")).toBeNull();
    for (const language of ["en", "es"]) expect(playWords(question, language).options.map((o) => o.id)).toEqual(question.options.map((o) => o.id));
  });

  it("ignores a stored value that is not a known question and day", () => {
    for (const bad of ["x", "null", JSON.stringify({ day: DAY, qid: "nope" }), JSON.stringify({ day: "today", qid: THEORY_QUESTIONS[0]!.id })]) {
      localStorage.setItem("skill-tree:football:play-shown", bad);
      expect(loadShown("football"), bad).toBeNull();
    }
  });
});

describe("playWords", () => {
  const question = THEORY_QUESTIONS[0]!;

  it("gives English as written and Spanish when there is a translation", () => {
    expect(playWords(question, "en").scenario).toBe(question.scenario);
    expect(playWords(question, "es").scenario).not.toBe(question.scenario);
    expect(playWords(question, "fr").scenario).toBe(question.scenario);
    expect(playWords(question, "es").options.map((o) => o.tier)).toEqual(question.options.map((o) => o.tier));
  });
});
