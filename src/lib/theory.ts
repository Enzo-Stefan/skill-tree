import { THEORY_LEVELS, THEORY_QUESTIONS, type TheoryQuestion, type TheoryTier } from "../data/theory";
import { theoryEs } from "../data/es/theory";
import { XP_AMOUNTS } from "../data/xp";
import { positionGroup } from "./ratingHistory";
import { dayNumber, hash, random } from "./seed";
import { amountFor, award, theoryKey, type XpEvent } from "./xp";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function pickPlay(day: string, level: string | null, position: string | null, pool: TheoryQuestion[] = THEORY_QUESTIONS): TheoryQuestion | null {
  const known = THEORY_LEVELS.find((l) => l === level) ?? "beginner";
  const group = positionGroup(position);
  const eligible = (levelId: string) =>
    pool.filter((q) => q.level === levelId && (q.position === "any" || q.position === group)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const options = eligible(known);
  const from = options.length > 0 ? options : eligible("beginner");
  if (from.length === 0) return null;
  const size = from.length;
  return from[((dayNumber(day) % size) + size) % size]!;
}

export function optionOrder(question: TheoryQuestion, day: string): string[] {
  const rand = random(hash(`${day}:${question.id}`));
  const ids = question.options.map((o) => o.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids;
}

export const playXp = (tier: TheoryTier): number => XP_AMOUNTS.theory[tier];

export function activePlay(events: XpEvent[], day: string): XpEvent | undefined {
  const key = theoryKey(day);
  return events.find((e) => e.active && (e.key === key || e.key.startsWith(`${key}:`)));
}

export function applyPlay(events: XpEvent[], day: string, tier: TheoryTier, now: string): XpEvent[] {
  if (activePlay(events, day)) return events;
  const first = theoryKey(day);
  let key = first;
  for (let n = 2; events.some((e) => e.key === key); n++) key = `${first}:${n}`;
  const cap = amountFor(key);
  return cap === null ? events : award(events, key, Math.min(playXp(tier), cap), now);
}

export function theoryDaysFromLedger(events: XpEvent[]): string[] {
  const days: string[] = [];
  for (const e of events) {
    const m = e.active ? /^theory:(\d{4}-\d{2}-\d{2})(?::\d+)?$/.exec(e.key) : null;
    if (m) days.push(m[1]!);
  }
  return days;
}

export interface PlayWords {
  scenario: string;
  concept: string;
  options: { id: string; tier: TheoryTier; text: string; why: string }[];
}

const WORDS: Record<string, Record<string, (typeof theoryEs)[string] | undefined> | undefined> = { es: theoryEs };

export function playWords(question: TheoryQuestion, language: string): PlayWords {
  const tr = WORDS[language]?.[question.id];
  return {
    scenario: tr?.scenario || question.scenario,
    concept: tr?.concept || question.concept,
    options: question.options.map((o) => ({ id: o.id, tier: o.tier, text: tr?.options[o.id]?.text || o.text, why: tr?.options[o.id]?.why || o.why })),
  };
}

export interface PlayAnswer {
  day: string;
  qid: string;
  optionId: string;
}

const answerKey = (treeId: string) => `skill-tree:${treeId}:theory`;

export function cleanAnswer(raw: unknown): PlayAnswer | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { day, qid, optionId } = raw as Partial<PlayAnswer>;
  if (typeof day !== "string" || !DAY.test(day) || typeof qid !== "string" || typeof optionId !== "string") return null;
  const question = THEORY_QUESTIONS.find((q) => q.id === qid);
  return question?.options.some((o) => o.id === optionId) ? { day, qid, optionId } : null;
}

export function loadAnswer(treeId: string): PlayAnswer | null {
  try {
    const raw = localStorage.getItem(answerKey(treeId));
    return raw ? cleanAnswer(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveAnswer(treeId: string, answer: PlayAnswer): void {
  try {
    localStorage.setItem(answerKey(treeId), JSON.stringify(answer));
  } catch {
    // Storage can be blocked. The answer still counts for this visit and the XP is already in the ledger.
  }
}

const shownKey = (treeId: string) => `skill-tree:${treeId}:play-shown`;

export interface PlayShown {
  day: string;
  qid: string;
}

export function loadShown(treeId: string): PlayShown | null {
  try {
    const raw = JSON.parse(localStorage.getItem(shownKey(treeId)) ?? "null") as Partial<PlayShown> | null;
    if (!raw || typeof raw.day !== "string" || !DAY.test(raw.day) || typeof raw.qid !== "string") return null;
    return THEORY_QUESTIONS.some((q) => q.id === raw.qid) ? { day: raw.day, qid: raw.qid } : null;
  } catch {
    return null;
  }
}

export function saveShown(treeId: string, shown: PlayShown): void {
  try {
    localStorage.setItem(shownKey(treeId), JSON.stringify(shown));
  } catch {
    // Storage can be unavailable (private mode); the day's question is then just not remembered.
    return;
  }
}

export function clearShown(treeId: string): void {
  try {
    localStorage.removeItem(shownKey(treeId));
  } catch {
    // Nothing to clear if storage is unavailable.
    return;
  }
}

export function clearAnswer(treeId: string): void {
  try {
    localStorage.removeItem(answerKey(treeId));
  } catch {
    // Storage can be blocked. The app still forgets the answer for this visit.
  }
}
