import { countryByCode } from "../data/countries";
import type { Continent, Hemisphere } from "../types";

// The leaderboard's rules (#96), written once in TypeScript. The database does the real ranking and
// enforces the same rules in migration 005 (supabase/migrations/005_leaderboard.sql); these functions
// are the reference the tests hold both to, and what the app uses to check input before sending it.
//
// Players are ranked by a tuple, not a weighted sum: skills finished first, then level step, then the
// best 30 m sprint (lower is better, no time ranks last). Skills come first because players pick their
// own level, so level alone would let anyone claim the top by choosing Expert.

export const LEADERBOARD_LIMIT = 50;

export const MIN_SPRINT_SECONDS = 3.6;
export const MAX_SPRINT_SECONDS = 15;

export const IMPROVE_EVERY_MS = 24 * 60 * 60 * 1000;

export const NAME_MIN = 3;
export const NAME_MAX = 20;

export function levelStepOf(levelIds: string[], levelId: string | null, step: number): number {
  const index = levelId === null ? -1 : levelIds.indexOf(levelId);
  if (index < 0) return 0;
  return index * 4 + Math.min(4, Math.max(1, Math.round(step)));
}

export function continentOf(countryCode: string | null): Continent | null {
  return countryByCode(countryCode)?.continent ?? null;
}

export function hemisphereFor(countryCode: string | null, picked: Hemisphere | null): Hemisphere | null {
  const country = countryByCode(countryCode);
  if (!country) return null;
  if (country.crossesEquator) return picked;
  return country.capitalLat >= 0 ? "N" : "S";
}

export const BLOCKED_STEMS = ["fuck", "shit", "bitch", "cunt", "nigg", "whore", "hitler", "mierda", "pendejo", "cabron", "faggot"];
export const BLOCKED_WORDS = ["fag", "slut", "rape", "nazi", "puta", "puto", "joder", "coño", "verga", "pija", "violar", "culo", "marica", "maricon", "chinga"];
export const ALLOWED_WORDS = [
  "scunthorpe", "niggle", "niggling", "niggemann",
  "shitake", "yamashita", "matsushita", "kinoshita", "morishita", "ishita", "kshitij", "yoshitaka", "mishit", "pushit", "pushitup",
  "putto", "rappe",
];

// Cyrillic and Greek letters that look like Latin ones, character for character (same length), and the
// Turkish dotless ı. Upper case is listed too so the database gets it right even where its lower() only
// knows ASCII; here it is inert.
export const HOMOGLYPH_FROM = "авеёіїјкмнорстухѕһӏАВЕЁІЇЈКМНОРСТУХЅҺӀαβεηικνορτυχάέήίόύΑΒΕΗΙΚΝΟΡΤΥΧΆΈΉΊΌΎζΖı";
export const HOMOGLYPH_TO = "abeeiijkmhopctyxshlabeeiijkmhopctyxshlabenikvoptuxaeniouabehiknoptyxaehioyzzi";
export const LOOKALIKE_FROM = "013457";
export const LOOKALIKE_TO = "oieast";

export const NAME_LETTERS =
  "A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u1E00-\u1EFF\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03CE\u0400-\u0481\u048A-\u04FF";

export const NAME_PATTERN = `^[0-9${NAME_LETTERS}][0-9${NAME_LETTERS} ._-]*$`;

export const SCRIPT_CLASSES = ["[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]", "[\u0400-\u04FF]", "[\u0370-\u03FF]"];

function translateChars(text: string, from: string, to: string): string {
  const f = [...from];
  const t = [...to];
  return [...text].map((c) => {
    const i = f.indexOf(c);
    return i < 0 ? c : (t[i] ?? "");
  }).join("");
}

/**
 * The name as it is stored: NFKC, so fullwidth "ｆｕｃｋ", maths letters "𝐟𝐮𝐜𝐤" and the long s in "ſhit" become
 * plain letters, and spaces trimmed from both ends. The database trigger does the same; send this.
 */
export function normalizeDisplayName(name: string): string {
  return name.normalize("NFKC").replace(/^ +| +$/g, "");
}

/**
 * What must be unique: lower case with Cyrillic and Greek look-alikes turned into Latin letters, so an
 * all-Cyrillic "Сосо" can't stand in for "Coco". Same as public.display_name_key() in the database.
 */
export function displayNameKey(name: string): string {
  // Look-alikes before and after lower case, so capital Greek Ν reads as n (as in the database).
  return translateChars(translateChars(name, HOMOGLYPH_FROM, HOMOGLYPH_TO).toLowerCase(), HOMOGLYPH_FROM, HOMOGLYPH_TO);
}

function foldLetters(word: string): string {
  const lower = displayNameKey(word).replace(/[ñÑ]/g, "n~");
  return lower.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/n~/g, "ñ");
}

function squeeze(word: string): string {
  return word.replace(/(.)\1+/gu, "$1");
}

function nameWords(name: string): { mapped: string; bare: string }[] {
  const words: { mapped: string; bare: string }[] = [];
  let run = { mapped: "", bare: "" };
  for (const raw of name.split(/[\s._-]+/)) {
    const letters = foldLetters(raw);
    const mapped = translateChars(letters, LOOKALIKE_FROM, LOOKALIKE_TO).replace(/[^a-zñ]/g, "");
    const bare = letters.replace(/[^a-zñ]/g, "");
    if (!mapped) continue;
    if ([...mapped].length <= 2) {
      run = { mapped: run.mapped + mapped, bare: run.bare + bare };
      continue;
    }
    if (run.mapped) words.push(run);
    run = { mapped: "", bare: "" };
    words.push({ mapped, bare });
  }
  if (run.mapped) words.push(run);
  return words;
}

function isBlockedName(name: string): boolean {
  return nameWords(normalizeDisplayName(name)).some(({ mapped, bare }) => {
    const forms = [mapped, squeeze(mapped), bare, squeeze(bare)];
    const endings = (form: string) => [form, form.replace(/s$/, ""), form.replace(/es$/, "")];
    if ([bare, squeeze(bare)].some((form) => endings(form).some((w) => ALLOWED_WORDS.includes(w)))) return false;
    if (forms.some((form) => BLOCKED_STEMS.some((stem) => form.includes(stem)))) return true;
    return forms.some((form) => endings(form).some((w) => BLOCKED_WORDS.includes(w)));
  });
}

function mixesScripts(name: string): boolean {
  return SCRIPT_CLASSES.filter((c) => new RegExp(c, "u").test(name)).length > 1;
}

export function displayNameError(name: string): "too-short" | "too-long" | "characters" | "blocked" | null {
  const clean = normalizeDisplayName(name);
  const length = [...clean].length; // code points, as the database's char_length counts them
  if (length < NAME_MIN) return "too-short";
  if (length > NAME_MAX) return "too-long";
  if (!new RegExp(NAME_PATTERN, "u").test(clean)) return "characters";
  if (mixesScripts(clean)) return "characters";
  if (isBlockedName(clean)) return "blocked";
  return null;
}

export const SKILLS_PER_DAY = 3;

export const FIRST_SPRINT_FLOOR = 4.5;

export const SPRINT_STEP = 0.95;

/**
 * What the database keeps per player and tree. Times are when the value last rose (or got faster).
 * `bestSprint` is shown and ranked, and is cleared when the player clears their 30 m results.
 * `sprintRecord` is the fastest time ever accepted and is never cleared, so clearing results can't
 * reset the once-per-24-hours limit on getting faster. Opting out of the leaderboard only hides the
 * row; the snapshot and its timers are kept, so opting out and back in resets nothing.
 */
export interface ScoreSnapshot {
  skills: number;
  levelStep: number;
  bestSprint: number | null;
  sprintRecord: number | null;
  sprintImprovedAt: number | null;
  levelStepRaisedAt: number | null;
  skillsRaisedAt: number | null;
}

export interface ScoreInput {
  skills: number;
  levelStep: number;
  sprintTimes: number[];
}

export function sprintIsPossible(seconds: number): boolean {
  return Number.isFinite(seconds) && seconds >= MIN_SPRINT_SECONDS && seconds <= MAX_SPRINT_SECONDS;
}

/**
 * Rounds a time to 0.01 s, half up, like the database's round(x, 2) on numeric. Plain
 * Math.round(x * 100) / 100 gets some halves wrong (4.005 * 100 is 400.49999...), so the float noise is
 * trimmed first. Only for positive times; the tests check it against exact decimal rounding.
 */
export function roundSprint(seconds: number): number {
  return Math.round(Number((seconds * 100).toPrecision(12))) / 100;
}

export function bestPossibleSprint(times: number[]): number | null {
  const possible = times.filter(sprintIsPossible);
  return possible.length ? roundSprint(Math.min(...possible)) : null;
}

/**
 * The stored score after the player's progress changed, with the cheating limits applied. The database
 * trigger in migration 005 follows the same steps one for one.
 * - First save (no stored score yet): skills at most SKILLS_PER_DAY (3), level step at most 1, and a sprint
 *   no faster than FIRST_SPRINT_FLOOR (4.5 s). Each 24-hour timer starts when its value is above zero or set.
 * - Skills can always go down (the timer is left alone); they can rise by at most 3, once per 24 hours.
 *   One timer: a raise of 1 uses up the day, so a second skill finished later that day counts the next day.
 * - The level step can always go down; it can rise by 1, once per 24 hours.
 * - Sprint (impossible times, under 3.6 s or over 15 s, are ignored; the fastest is rounded to 0.01 s):
 *   - no 30 m results at all: the best is cleared (off the sprint board); the record and timer are kept;
 *   - only impossible times: nothing changes;
 *   - no record yet: the time, but no faster than 4.5 s, becomes the record;
 *   - faster than the record with 24 hours since the last improvement: a new record, but at most 5% faster
 *     (no faster than the record times SPRINT_STEP, rounded to 0.01 s);
 *   - as fast as the record or slower: taken as it is;
 *   - faster than the record too soon: the previous best stays, or the record if the best was cleared.
 */
export function applyScoreUpdate(prev: ScoreSnapshot | null, input: ScoreInput, now: number): ScoreSnapshot {
  const skillCount = Math.max(0, Math.floor(input.skills));
  const wanted = Math.max(0, Math.min(16, Math.floor(input.levelStep)));
  const hasSprint = input.sprintTimes.length > 0;
  const sprint = bestPossibleSprint(input.sprintTimes);

  if (!prev) {
    const skills = Math.min(skillCount, SKILLS_PER_DAY);
    const levelStep = Math.min(wanted, 1);
    const first = sprint === null ? null : Math.max(sprint, FIRST_SPRINT_FLOOR);
    return {
      skills,
      skillsRaisedAt: skills > 0 ? now : null,
      levelStep,
      levelStepRaisedAt: levelStep > 0 ? now : null,
      bestSprint: first,
      sprintRecord: first,
      sprintImprovedAt: first === null ? null : now,
    };
  }

  let { skills, skillsRaisedAt } = prev;
  if (skillCount <= prev.skills) {
    skills = skillCount;
  } else if (prev.skillsRaisedAt === null || now - prev.skillsRaisedAt >= IMPROVE_EVERY_MS) {
    skills = Math.min(skillCount, prev.skills + SKILLS_PER_DAY);
    skillsRaisedAt = now;
  }

  let { levelStep, levelStepRaisedAt } = prev;
  if (wanted <= prev.levelStep) {
    levelStep = wanted;
  } else if (prev.levelStepRaisedAt === null || now - prev.levelStepRaisedAt >= IMPROVE_EVERY_MS) {
    levelStep = prev.levelStep + 1;
    levelStepRaisedAt = now;
  }

  let { bestSprint, sprintRecord, sprintImprovedAt } = prev;
  if (!hasSprint) {
    bestSprint = null;
  } else if (sprint === null) {
    // Only impossible times: nothing changes.
  } else if (prev.sprintRecord === null) {
    bestSprint = Math.max(sprint, FIRST_SPRINT_FLOOR);
    sprintRecord = bestSprint;
    sprintImprovedAt = now;
  } else if (
    sprint < prev.sprintRecord &&
    (prev.sprintImprovedAt === null || now - prev.sprintImprovedAt >= IMPROVE_EVERY_MS)
  ) {
    bestSprint = Math.max(sprint, roundSprint(prev.sprintRecord * SPRINT_STEP));
    sprintRecord = bestSprint;
    sprintImprovedAt = now;
  } else if (sprint >= prev.sprintRecord) {
    bestSprint = sprint;
  } else {
    bestSprint = prev.bestSprint ?? prev.sprintRecord;
  }

  return { skills, skillsRaisedAt, levelStep, levelStepRaisedAt, bestSprint, sprintRecord, sprintImprovedAt };
}

export interface BoardEntry {
  userId: string;
  rowKey: string;
  displayName: string;
  countryCode: string | null;
  hemisphere: Hemisphere | null;
  skills: number;
  levelStep: number;
  bestSprint: number | null;
  testValue?: number | null;
}

export function compareOverall(a: BoardEntry, b: BoardEntry): number {
  if (a.skills !== b.skills) return b.skills - a.skills;
  if (a.levelStep !== b.levelStep) return b.levelStep - a.levelStep;
  if (a.bestSprint === b.bestSprint) return 0;
  if (a.bestSprint === null) return 1;
  if (b.bestSprint === null) return -1;
  return a.bestSprint - b.bestSprint;
}

export function compareByTest(better: "lower" | "higher") {
  return (a: BoardEntry, b: BoardEntry): number => {
    const x = a.testValue ?? null;
    const y = b.testValue ?? null;
    if (x === y) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return better === "lower" ? x - y : y - x;
  };
}

/**
 * Plain Unicode code-point order, like the database's `collate "C"` (UTF-8 bytes sort in code-point
 * order). Not localeCompare, which follows the browser's language, and not `<`, which compares UTF-16 units.
 */
export function compareCodePoints(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

export function rankEntries(
  entries: BoardEntry[],
  byTest?: { better: "lower" | "higher" },
): { entry: BoardEntry; rank: number }[] {
  const compare = byTest ? compareByTest(byTest.better) : compareOverall;
  const pool = byTest ? entries.filter((e) => e.testValue !== null && e.testValue !== undefined) : entries;
  const sorted = [...pool].sort(
    (a, b) => compare(a, b) || compareCodePoints(a.displayName, b.displayName) || compareCodePoints(a.userId, b.userId),
  );
  const out: { entry: BoardEntry; rank: number }[] = [];
  sorted.forEach((entry, i) => {
    const rank = i > 0 && compare(sorted[i - 1], entry) === 0 ? out[i - 1].rank : i + 1;
    out.push({ entry, rank });
  });
  return out;
}

