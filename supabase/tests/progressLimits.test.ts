import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { football as footballTree } from "../../src/data/football";
import { weights as weightsTree } from "../../src/data/weights";
import { MAX_ENTRIES } from "../../src/lib/lifts";
import { MAX_RESULTS, MAX_VALUE } from "../../src/lib/results";
import { MAX_SESSION_ENTRIES } from "../../src/lib/sessions";

// Runs the progress table's scripts and 015 in an in-memory Postgres: the size limits, as a signed-in player.

const sql = (file: string) => readFileSync(new URL(`../migrations/${file}`, import.meta.url), "utf8");

const AUTH_STUB = `
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create role anon; create role authenticated;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

const ME = "00000000-0000-0000-0000-000000000001";
let db: PGlite;

const save = (values: { tree?: string; done?: string[]; liftLog?: unknown; results?: unknown; sessions?: unknown }) =>
  db.query(
    `insert into public.progress (user_id, tree_id, done, lift_log, results, sessions)
     values ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb)
     on conflict (user_id, tree_id) do update
       set done = excluded.done, lift_log = excluded.lift_log, results = excluded.results, sessions = excluded.sessions`,
    [ME, values.tree ?? "football", values.done ?? [], JSON.stringify(values.liftLog ?? []), JSON.stringify(values.results ?? []), JSON.stringify(values.sessions ?? [])],
  );

beforeEach(async () => {
  db = new PGlite();
  await db.exec(AUTH_STUB);
  for (const file of ["001_progress.sql", "003_lift_log_and_results.sql", "004_sessions.sql", "015_progress_limits.sql"]) await db.exec(sql(file));
  await db.query("insert into auth.users (id) values ($1)", [ME]);
  await db.query("select set_config('test.uid', $1, false)", [ME]);
  await db.exec("set role authenticated");
});

describe("progress limits", () => {
  it("accepts every tree the app has", async () => {
    for (const tree of [footballTree, weightsTree]) await save({ tree: tree.id, done: tree.skills.map((s) => s.id) });
  });

  it("accepts the largest lists the app can save", async () => {
    const skillId = [...footballTree.skills, ...weightsTree.skills].map((s) => s.id).sort((a, b) => b.length - a.length)[0]!;
    const date = "2026-12-28";
    await save({
      liftLog: Array.from({ length: MAX_ENTRIES }, () => ({ skillId, date, kg: 499.5 })),
      results: Array.from({ length: MAX_RESULTS }, () => ({ skillId, date, value: MAX_VALUE - 0.01 })),
      sessions: Array.from({ length: MAX_SESSION_ENTRIES }, () => ({ skillId, date })),
    });
  });

  it("refuses a made-up tree", async () => {
    await expect(save({ tree: "junk-1" })).rejects.toThrow(/progress_known_tree/);
  });

  const huge = "x".repeat(500_000);
  it.each([
    ["progress_done_size", { done: [huge] }],
    ["progress_lift_log_size", { liftLog: [huge] }],
    ["progress_results_size", { results: [{ note: huge }] }],
    ["progress_sessions_size", { sessions: [huge] }],
  ])("refuses an oversized entry (%s)", async (constraint, values) => {
    await expect(save(values)).rejects.toThrow(new RegExp(constraint));
  });

  it("can be run twice", async () => {
    await db.exec("reset role");
    await db.exec(sql("015_progress_limits.sql"));
  });
});
