import type { SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const accountsConfigured = Boolean(url && anonKey);

let client: Promise<SupabaseClient | null> | null = null;

export function loadSupabase(): Promise<SupabaseClient | null> {
  if (!url || !anonKey) return Promise.resolve(null);
  client ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(url, anonKey));
  client.catch(() => {
    client = null;
  });
  return client;
}

/**
 * True when this page load may already hold a session: Supabase keeps it in
 * localStorage as `sb-<project>-auth-token`, and Google sends the player back with
 * `?code=` or `#access_token=` in the address. Only then is the library needed at startup.
 */
export function mayHaveSession(): boolean {
  if (!accountsConfigured) return false;
  if (window.location.search.includes("code=") || window.location.hash.includes("access_token")) return true;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("sb-") && key.endsWith("-auth-token")) return true;
    }
  } catch {
    // Storage can be blocked. Then there is no saved session to restore.
  }
  return false;
}
