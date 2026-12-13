import type { Level, PerLevel, Routine, Skill, SkillState, TestCheck, Tree } from "../types";

export function skillState(skill: Skill, done: Set<string>): SkillState {
  if (done.has(skill.id)) return "done";
  return skill.requires.every((r) => done.has(r)) ? "available" : "locked";
}

export function levelInfo(levels: Level[], count: number): { current: Level; next: Level | null } {
  let current = levels[0];
  let next: Level | null = levels[1] ?? null;
  levels.forEach((lvl, i) => {
    if (count >= lvl.at) {
      current = lvl;
      next = levels[i + 1] ?? null;
    }
  });
  return { current, next };
}

export function newlyUnlocked(tree: Tree, done: Set<string>, skillId: string): Skill[] {
  const after = new Set(done).add(skillId);
  return tree.skills.filter(
    (s) => skillState(s, done) === "locked" && skillState(s, after) === "available",
  );
}

export function completedDependents(tree: Tree, done: Set<string>, skillId: string): Skill[] {
  return tree.skills.filter((s) => s.requires.includes(skillId) && done.has(s.id));
}

export function nextSkill(tree: Tree, done: Set<string>): Skill | null {
  const open = tree.skills.filter((s) => skillState(s, done) === "available");
  if (open.length === 0) return null;
  const shared = open.find((s) => s.branch === null);
  if (shared) return shared;
  const share = (branchId: string) => {
    const skills = tree.skills.filter((s) => s.branch === branchId);
    return skills.filter((s) => done.has(s.id)).length / skills.length;
  };
  const order = (branchId: string | null) => tree.branches.findIndex((b) => b.id === branchId);
  return [...open].sort(
    (a, b) => share(a.branch!) - share(b.branch!) || order(a.branch) - order(b.branch) || a.row - b.row || a.x - b.x,
  )[0];
}

const storageKey = (treeId: string) => `skill-tree:${treeId}`;

export function loadProgress(tree: Tree): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey(tree.id)) ?? "[]");
    const ids = new Set(tree.skills.map((s) => s.id));
    return new Set(Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string" && ids.has(id)) : []);
  } catch {
    return new Set();
  }
}

export function saveProgress(treeId: string, done: Set<string>): void {
  try {
    localStorage.setItem(storageKey(treeId), JSON.stringify([...done]));
  } catch {
    // Storage can be blocked (private mode). The app still works for this visit.
  }
}

const playerLevelKey = (treeId: string) => `skill-tree:${treeId}:player-level`;

export function loadPlayerLevel(tree: Tree): string | null {
  try {
    const id = localStorage.getItem(playerLevelKey(tree.id));
    return tree.playerLevels?.some((l) => l.id === id) ? id : null;
  } catch {
    return null;
  }
}

export function savePlayerLevel(treeId: string, levelId: string): void {
  try {
    localStorage.setItem(playerLevelKey(treeId), levelId);
  } catch {
    // Storage can be blocked. The choice still works for this visit.
  }
}

const playerStepKey = (treeId: string) => `skill-tree:${treeId}:player-step`;
const levelAskedKey = (treeId: string) => `skill-tree:${treeId}:level-asked`;

function hasSavedState(treeId: string): boolean {
  if (localStorage.getItem(playerLevelKey(treeId)) !== null) return true;
  if (localStorage.getItem(playerStepKey(treeId)) !== null) return true;
  const raw: unknown = JSON.parse(localStorage.getItem(storageKey(treeId)) ?? "[]");
  return Array.isArray(raw) && raw.length > 0;
}

/** Whether the level question has been answered or skipped, so it is only asked once. */
export function loadLevelAsked(treeId: string): boolean {
  try {
    const stored = localStorage.getItem(levelAskedKey(treeId));
    if (stored !== null) return stored === "1";
    return hasSavedState(treeId);
  } catch {
    return false;
  }
}

export function saveLevelAsked(treeId: string): void {
  try {
    localStorage.setItem(levelAskedKey(treeId), "1");
  } catch {
    // Storage can be blocked. Then it is asked again next visit.
  }
}

export function loadPlayerStep(treeId: string): number {
  try {
    return cleanStep(Number(localStorage.getItem(playerStepKey(treeId))));
  } catch {
    return 1;
  }
}

export function savePlayerStep(treeId: string, step: number): void {
  try {
    localStorage.setItem(playerStepKey(treeId), String(cleanStep(step)));
  } catch {
    // Storage can be blocked. The step still works for this visit.
  }
}

export function clearPlayerLevel(treeId: string): void {
  try {
    localStorage.removeItem(playerLevelKey(treeId));
    localStorage.removeItem(playerStepKey(treeId));
    localStorage.removeItem(levelAskedKey(treeId));
  } catch {
    // Storage can be blocked. The app still forgets the level for this visit.
  }
}

export const STEPS_PER_LEVEL = 4;

export interface Rung {
  levelId: string;
  step: number;
}

export function cleanStep(step: unknown): number {
  return Number.isInteger(step) && (step as number) >= 1 && (step as number) <= STEPS_PER_LEVEL ? (step as number) : 1;
}

export function rungName(tree: Tree, rung: Rung | null): string | null {
  const level = tree.playerLevels?.find((l) => l.id === rung?.levelId);
  return level && rung ? `${level.name} ${cleanStep(rung.step)}` : null;
}

export function nextRung(tree: Tree, rung: Rung | null): Rung | null {
  const levels = tree.playerLevels ?? [];
  const index = levels.findIndex((l) => l.id === rung?.levelId);
  if (!rung || index < 0) return null;
  const step = cleanStep(rung.step);
  if (step < STEPS_PER_LEVEL) return { levelId: rung.levelId, step: step + 1 };
  return index + 1 < levels.length ? { levelId: levels[index + 1].id, step: 1 } : null;
}

export function targetValue(tree: Tree, skill: Skill, rung: Rung | null): number | null {
  const levels = tree.playerLevels ?? [];
  const index = levels.findIndex((l) => l.id === rung?.levelId);
  const values = skill.targets?.values;
  if (!values || !rung || index < 0) return null;
  const at = (i: number) => Math.round(values[levels[i].id] * 100);
  const from = at(index);
  const to = index + 1 < levels.length ? at(index + 1) : index > 0 ? from + (from - at(index - 1)) : from;
  const exact = from + ((to - from) * (cleanStep(rung.step) - 1)) / STEPS_PER_LEVEL;
  return (to < from ? Math.ceil(exact - 0.5) : Math.round(exact)) / 100;
}

export function formatNumber(n: number, locale = "en"): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2, useGrouping: false }).format(n);
}

export function testTargets(tree: Tree, rung: Rung | null, locale = "en"): { skillName: string; target: string }[] {
  return tree.skills.flatMap((s) => {
    const target = targetFor(tree, s, rung, locale);
    return target ? [{ skillName: s.name, target }] : [];
  });
}

export function timeLimit(tree: Tree, skill: Skill, rung: Rung | null): number | null {
  if (skill.check?.kind !== "time") return null;
  return skill.check.under ?? targetValue(tree, skill, rung);
}

export function targetFor(tree: Tree, skill: Skill, rung: Rung | null, locale = "en"): string | null {
  const value = targetValue(tree, skill, rung);
  return value === null || !skill.targets ? null : skill.targets.text.replace("{n}", formatNumber(value, locale));
}

export interface SummaryWords {
  headline: (title: string, done: number, total: number, rank: string) => string;
  training: (rung: string) => string;
}

const ENGLISH_SUMMARY: SummaryWords = {
  headline: (title, done, total, rank) => `My ${title}: ${done}/${total} skills, rank ${rank}.`,
  training: (rung) => ` Training at ${rung}.`,
};

export function progressSummary(tree: Tree, done: Set<string>, rung: Rung | null = null, words: SummaryWords = ENGLISH_SUMMARY): string {
  const { current } = levelInfo(tree.levels, done.size);
  const training = rungName(tree, rung);
  const lines = tree.branches.map((b) => {
    const skills = tree.skills.filter((s) => s.branch === b.id);
    const count = skills.filter((s) => done.has(s.id)).length;
    return `${b.name}: ${count}/${skills.length}`;
  });
  const levelText = training ? words.training(training) : "";
  return [`${words.headline(tree.title, done.size, tree.skills.length, current.name)}${levelText}`, ...lines].join("\n");
}

const MAX_NAME_LENGTH = 24;

export function validateTree(tree: Tree): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const branchIds = new Set(tree.branches.map((b) => b.id));
  for (const s of tree.skills) {
    if (ids.has(s.id)) errors.push(`Duplicate skill id: ${s.id}`);
    ids.add(s.id);
    if (s.branch !== null && !branchIds.has(s.branch)) errors.push(`${s.id}: unknown branch ${s.branch}`);
  }
  for (const s of tree.skills) {
    for (const field of ["name", "drill", "test", "tip"] as const) {
      if (!s[field].trim()) errors.push(`${s.id}: ${field} is empty`);
    }
    if (s.name.length > MAX_NAME_LENGTH) {
      errors.push(`${s.id}: name "${s.name}" is longer than ${MAX_NAME_LENGTH} characters and won't fit under its tile`);
    }
    if (s.targets) {
      const { text, values } = s.targets;
      const slots = text.split("{n}").length - 1;
      if (slots === 0) errors.push(`${s.id}: target text has no {n} where the number goes`);
      if (slots > 1) errors.push(`${s.id}: target text has more than one {n}, only the first gets the number`);
      const levelIds = (tree.playerLevels ?? []).map((l) => l.id);
      if (levelIds.length === 0) errors.push(`${s.id}: has targets, but the tree has no playerLevels`);
      const missing = levelIds.filter((id) => !(id in values));
      const extra = Object.keys(values).filter((id) => !levelIds.includes(id));
      const bad = levelIds.filter((id) => id in values && !(Number.isFinite(values[id]) && values[id] > 0));
      if (missing.length) errors.push(`${s.id}: no target for level ${missing.join(", ")}`);
      if (extra.length) errors.push(`${s.id}: target for unknown level ${extra.join(", ")}`);
      if (bad.length) errors.push(`${s.id}: target for level ${bad.join(", ")} is not a positive number`);
      const nums = levelIds.map((id) => values[id]).filter((v) => Number.isFinite(v));
      const ups = nums.slice(1).map((v, i) => Math.sign(v - nums[i]));
      if (nums.length === levelIds.length && ups.length > 0 && !(ups.every((d) => d > 0) || ups.every((d) => d < 0))) {
        errors.push(`${s.id}: targets must get harder at every level, all in the same direction`);
      }
    } else if (!/\d/.test(s.test)) {
      errors.push(`${s.id}: test has no number in it, so nobody can tell when they've passed`);
    }
    errors.push(...checkErrors(s));
    if (s.routine) errors.push(...routineErrors(tree, s.id, s.routine));
  }
  if ((tree.playerLevels ?? []).some((l) => l.id === "all")) {
    errors.push(`player level id "all" is reserved for trees without levels; pick another id`);
  }
  const withRoutine = tree.skills.filter((s) => s.routine).length;
  if (withRoutine > 0 && withRoutine < tree.skills.length) {
    for (const s of tree.skills) if (!s.routine) errors.push(`${s.id}: has no routine, but other skills in this tree do`);
  }
  const roots = tree.skills.filter((s) => s.requires.length === 0);
  if (roots.length !== 1) errors.push(`Tree needs exactly 1 start skill, found ${roots.length}`);
  const lastLevel = tree.levels[tree.levels.length - 1];
  if (lastLevel && lastLevel.at !== tree.skills.length) {
    errors.push(`Top level "${lastLevel.name}" is at ${lastLevel.at}, but the tree has ${tree.skills.length} skills`);
  }
  const byId = new Map(tree.skills.map((s) => [s.id, s]));
  for (const s of tree.skills) {
    for (const r of s.requires) {
      const parent = byId.get(r);
      if (!parent) errors.push(`${s.id}: requires unknown skill ${r}`);
      else if (parent.row >= s.row) errors.push(`${s.id}: requires ${r}, which is not on an earlier row`);
    }
  }
  return errors;
}

function checkErrors(s: Skill): string[] {
  const c: TestCheck | undefined = s.check;
  if (!c) return [`${s.id}: has no check, so test mode can't count or time it`];
  const errors: string[] = [];
  const positive = (name: string, v: number | undefined) => {
    if (v !== undefined && !(Number.isFinite(v) && v > 0)) errors.push(`${s.id}: check ${name} must be a positive number`);
  };
  const hasNumber = (v: number) => new RegExp(`(^|[^\\d.])${v}([^\\d.]|$)`).test(s.test);
  const inText = (name: string, v: number) => {
    if (!hasNumber(v)) errors.push(`${s.id}: check ${name} ${v} isn't in the test text`);
  };
  const secondsInText = (name: string, v: number | undefined) => {
    if (v === undefined || hasNumber(v) || (v % 60 === 0 && hasNumber(v / 60))) return;
    errors.push(`${s.id}: check ${name} ${v} isn't in the test text`);
  };
  switch (c.kind) {
    case "hits":
      positive("needed", c.needed);
      positive("attempts", c.attempts);
      positive("seconds", c.seconds);
      if (c.needed > c.attempts) errors.push(`${s.id}: check needs ${c.needed} hits from only ${c.attempts} attempts`);
      inText("needed", c.needed);
      inText("attempts", c.attempts);
      secondsInText("seconds", c.seconds);
      break;
    case "count":
      positive("needed", c.needed);
      positive("seconds", c.seconds);
      inText("needed", c.needed);
      secondsInText("seconds", c.seconds);
      break;
    case "time":
      positive("under", c.under);
      positive("tries", c.tries);
      positive("reps", c.reps);
      if (c.under === undefined && !s.targets) errors.push(`${s.id}: timed check has no limit: give it under, or targets`);
      if (c.tries !== undefined && c.reps !== undefined) errors.push(`${s.id}: timed check can be best of tries or every one of reps, not both`);
      secondsInText("under", c.under);
      if (c.tries !== undefined) inText("tries", c.tries);
      if (c.reps !== undefined) inText("reps", c.reps);
      break;
    case "hold":
      positive("seconds", c.seconds);
      secondsInText("seconds", c.seconds);
      break;
  }
  return errors;
}

export function levelKeys(tree: Tree): string[] {
  const ids = (tree.playerLevels ?? []).map((l) => l.id);
  return ids.length ? ids : ["all"];
}

export function forLevel(values: PerLevel, levelId: string | null): number | null {
  if (levelId !== null && Number.isFinite(values[levelId])) return values[levelId];
  if (Number.isFinite(values.all)) return values.all;
  const first = Object.values(values).find((v) => Number.isFinite(v));
  return first ?? null;
}

function routineErrors(tree: Tree, id: string, r: Routine): string[] {
  const errors: string[] = [];
  const keys = levelKeys(tree);
  const perLevel = (where: string, values: PerLevel | undefined, min: number, max: number) => {
    if (!values) return;
    const missing = keys.filter((k) => !(k in values));
    if (missing.length) errors.push(`${id}: routine ${where} has no value for ${missing.join(", ")}`);
    const extra = Object.keys(values).filter((k) => !keys.includes(k));
    if (extra.length) errors.push(`${id}: routine ${where} has unknown level ${extra.join(", ")}`);
    for (const k of keys) {
      const v = values[k];
      if (k in values && !(Number.isFinite(v) && v >= min && v <= max)) errors.push(`${id}: routine ${where} for ${k} must be from ${min} to ${max}`);
    }
  };
  if (!r.warmUp?.trim()) errors.push(`${id}: routine warm-up is empty`);
  if (!r.coolDown?.trim()) errors.push(`${id}: routine cool-down is empty`);
  if (!Number.isInteger(r.sessionsPerWeek) || r.sessionsPerWeek < 1 || r.sessionsPerWeek > 7) {
    errors.push(`${id}: routine sessions per week must be a whole number from 1 to 7`);
  }
  perLevel("minutes", r.minutes, 5, 180);
  if (!r.exercises?.length) errors.push(`${id}: routine has no exercises`);
  (r.exercises ?? []).forEach((e, i) => {
    const where = `exercise ${i + 1}`;
    if (!e.name?.trim()) errors.push(`${id}: routine ${where} has no name`);
    if (!e.howTo?.trim()) errors.push(`${id}: routine ${where} has no how-to`);
    if ((e.reps === undefined) === (e.seconds === undefined)) errors.push(`${id}: routine ${where} needs reps or seconds, not both or neither`);
    perLevel(`${where} sets`, e.sets, 1, 20);
    perLevel(`${where} reps`, e.reps, 1, 200);
    perLevel(`${where} seconds`, e.seconds, 5, 3600);
    if (!(Number.isFinite(e.restSeconds) && e.restSeconds >= 0 && e.restSeconds <= 600)) errors.push(`${id}: routine ${where} rest must be from 0 to 600 seconds`);
  });
  return errors;
}
