import type { SupabaseClient } from "@supabase/supabase-js";
import type { Hemisphere, LeaderboardProfile, LeaderboardRow, LeaderboardScope, Tree } from "../types";
import { countryByCode } from "../data/countries";
import { continentOf, displayNameError, hemisphereFor, LEADERBOARD_LIMIT } from "./leaderboard";
import { STEPS_PER_LEVEL } from "./progress";

export const LEADERBOARD_TREE = "football";
export const SPRINT_TEST = "ft2";

export type NameProblem = "short" | "long" | "characters" | "blocked";

export function nameProblem(raw: string): NameProblem | null {
  const error = displayNameError(raw);
  if (error === "too-short") return "short";
  if (error === "too-long") return "long";
  return error;
}

export function needsHemispherePick(countryCode: string | null): boolean {
  return countryByCode(countryCode)?.crossesEquator === true;
}

export function flagEmoji(countryCode: string | null): string {
  if (!countryCode || !/^[A-Za-z]{2}$/.test(countryCode)) return "";
  return String.fromCodePoint(...[...countryCode.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function countryName(countryCode: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(countryCode) ?? countryCode;
  } catch {
    return countryByCode(countryCode)?.name ?? countryCode;
  }
}

export function scopeAvailable(scope: LeaderboardScope, profile: LeaderboardProfile | null): boolean {
  if (scope === "global") return true;
  if (!profile) return false;
  if (scope === "continent") return continentOf(profile.countryCode) !== null;
  if (scope === "hemisphere") return hemisphereFor(profile.countryCode, profile.hemisphere) !== null;
  return profile.countryCode !== null;
}

export function levelStepName(tree: Tree, levelStep: number): string | null {
  const level = (tree.playerLevels ?? [])[Math.floor((levelStep - 1) / STEPS_PER_LEVEL)];
  return level ? `${level.name} ${((levelStep - 1) % STEPS_PER_LEVEL) + 1}` : null;
}

export type LeaderboardErrorCode = "taken" | "blocked" | "signedOut" | "rateLimited" | "failed";

export class LeaderboardError extends Error {
  readonly code: LeaderboardErrorCode;
  readonly dbCode?: string;
  constructor(code: LeaderboardErrorCode, message: string, dbCode?: string) {
    super(message);
    this.code = code;
    this.dbCode = dbCode;
  }
}

interface ProfileRow {
  display_name: string;
  country_code: string | null;
  hemisphere: Hemisphere | null;
  leaderboard_opt_in: boolean;
}

export async function fetchProfile(client: SupabaseClient, userId: string): Promise<LeaderboardProfile | null> {
  const { data, error } = await client
    .from("profiles")
    .select("display_name, country_code, hemisphere, leaderboard_opt_in")
    .eq("user_id", userId)
    .maybeSingle<ProfileRow>();
  if (error) throw new LeaderboardError("failed", error.message);
  if (!data) return null;
  return {
    displayName: data.display_name,
    countryCode: data.country_code,
    hemisphere: data.hemisphere,
    leaderboardOptIn: data.leaderboard_opt_in,
  };
}

export function profileToRow(userId: string, profile: LeaderboardProfile) {
  const countryCode = profile.countryCode && countryByCode(profile.countryCode) ? profile.countryCode.toUpperCase() : null;
  return {
    user_id: userId,
    display_name: profile.displayName.trim(),
    country_code: countryCode,
    hemisphere: hemisphereFor(countryCode, profile.hemisphere),
    leaderboard_opt_in: profile.leaderboardOptIn,
  };
}

export async function saveProfile(client: SupabaseClient, userId: string, profile: LeaderboardProfile): Promise<void> {
  if (nameProblem(profile.displayName)) throw new LeaderboardError("blocked", "name");
  const { error } = await client.from("profiles").upsert(profileToRow(userId, profile), { onConflict: "user_id" });
  if (!error) return;
  if (error.code === "23505") throw new LeaderboardError("taken", error.message);
  if (error.code === "23514" || error.code === "P0001") throw new LeaderboardError("blocked", error.message);
  throw new LeaderboardError("failed", error.message);
}

interface BoardRow {
  rank: number | string;
  row_key: string;
  display_name: string;
  country_code: string | null;
  skills: number | string;
  level_step: number | string;
  best_sprint: number | string | null;
  is_me: boolean;
}

export interface LeaderboardResult {
  top: LeaderboardRow[];
  me: LeaderboardRow | null;
}

export function toResult(rows: BoardRow[]): LeaderboardResult {
  const mapped: LeaderboardRow[] = rows.map((r) => ({
    rank: Number(r.rank),
    rowKey: r.row_key,
    displayName: r.display_name,
    countryCode: r.country_code,
    skills: Number(r.skills),
    levelStep: Number(r.level_step),
    bestSprint: r.best_sprint === null ? null : Number(r.best_sprint),
    isMe: r.is_me,
  }));
  return { top: mapped.slice(0, LEADERBOARD_LIMIT), me: mapped.length > LEADERBOARD_LIMIT ? mapped[LEADERBOARD_LIMIT] : null };
}

export async function fetchLeaderboard(
  client: SupabaseClient,
  scope: LeaderboardScope,
  treeId: string,
  sprintOnly: boolean,
): Promise<LeaderboardResult> {
  const { data, error } = await client.rpc("leaderboard", {
    scope,
    tree_id: treeId,
    test_id: sprintOnly ? SPRINT_TEST : null,
  });
  if (error) throw new LeaderboardError("failed", error.message);
  return toResult((data ?? []) as BoardRow[]);
}

/** SQLSTATE 42501: an expired session reaches report_row() as the anon role, which has no execute grant. */
const DB_PERMISSION_DENIED = "42501";
/** SQLSTATE 28000: report_row() raises it when a signed-in call has no user id. */
const DB_NOT_SIGNED_IN = "28000";
/** SQLSTATE P0001: a plain RAISE. In report_row() the daily limit is the only one; a new plain RAISE there needs a new mapping. */
const DB_RAISE = "P0001";

export async function reportRow(client: SupabaseClient, rowKey: string, reason: string): Promise<void> {
  const { error } = await client.rpc("report_row", { row_key: rowKey, reason });
  if (!error) return;
  if (error.code === DB_PERMISSION_DENIED || error.code === DB_NOT_SIGNED_IN) throw new LeaderboardError("signedOut", error.message, error.code);
  if (error.code === DB_RAISE) throw new LeaderboardError("rateLimited", error.message, error.code);
  throw new LeaderboardError("failed", error.message, error.code);
}
