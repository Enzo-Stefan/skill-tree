import type { Celebration } from "../lib/celebration";

export type Effect = "done" | "unlock";

export function celebrationEffects(celebration: Celebration | null): Map<string, Effect> {
  if (!celebration) return new Map();
  return new Map<string, Effect>([[celebration.skillId, "done"], ...celebration.unlocked.map((id): [string, Effect] => [id, "unlock"])]);
}
