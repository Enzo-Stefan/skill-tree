import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";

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

const USER = "00000000-0000-0000-0000-000000000001";
let db: PGlite;

const item = (id: string, title: string, deleted = false) => ({ id, title, description: "", createdAt: "2026-12-01T10:00:00.000Z", deleted });

async function save(items: unknown, tree = "football"): Promise<number> {
  const r = await db.query<{ n: number }>("select public.save_own_achievements($1, $2::jsonb) as n", [tree, JSON.stringify(items)]);
  return r.rows[0]!.n;
}

const rows = async () => (await db.query("select id, title, deleted from public.own_achievements order by id")).rows;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(AUTH_STUB);
  await db.exec(sql("013_own_achievements.sql"));
  await db.exec(sql("013_own_achievements.sql"));
  await db.query("insert into auth.users (id) values ($1)", [USER]);
  await db.query("select set_config('test.uid', $1, false)", [USER]);
});

describe("013 own achievements", () => {
  it("saves valid entries and skips bad ones", async () => {
    expect(await save([item("entry-0001", "Cup"), item("entry-0002", "   "), item("entry-0003", "a".repeat(61)), item("x", "Short id")])).toBe(1);
    expect(await rows()).toEqual([{ id: "entry-0001", title: "Cup", deleted: false }]);
  });

  it("keeps a deleted entry deleted", async () => {
    await save([item("entry-0001", "Cup")]);
    await save([item("entry-0001", "", true)]);
    await save([item("entry-0001", "Cup")]);
    expect(await rows()).toEqual([{ id: "entry-0001", title: "", deleted: true }]);
  });

  it("refuses unknown trees and signed-out callers", async () => {
    await expect(save([], "chess")).rejects.toThrow();
    await db.query("select set_config('test.uid', '', false)");
    await expect(save([])).rejects.toThrow();
  });
});
