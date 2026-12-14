import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { SAVED_POSITIONS } from "../../src/lib/ratingHistory";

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

describe("player positions", () => {
  it("accepts every position the app can save, keeps old rows and rejects others", async () => {
    const db = new PGlite();
    await db.exec(AUTH_STUB);
    for (const file of ["001_progress.sql", "008_ratings.sql", "010_ratings_fixes.sql", "011_player_card_stamps.sql"]) await db.exec(sql(file));
    await db.query("insert into auth.users (id) values ($1)", [USER]);
    await db.query("insert into public.player_cards (user_id, player_position) values ($1, 'MID')", [USER]);
    await db.exec(sql("012_player_positions.sql"));
    await db.exec(sql("012_player_positions.sql"));
    for (const position of SAVED_POSITIONS) await db.query("update public.player_cards set player_position = $1", [position]);
    await db.query("update public.player_cards set player_position = null");
    await expect(db.query("update public.player_cards set player_position = 'XYZ'")).rejects.toThrow(/check constraint/);
  });
});
